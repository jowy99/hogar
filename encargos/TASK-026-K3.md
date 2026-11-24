# TASK-026 (K3) · App: calendario en Google y Apple
FILES: prototype/src/core/calendarLinks.ts prototype/src/core/calendarLinks.test.ts prototype/src/state/householdApi.ts prototype/src/screens/CalendarFeedSheet.tsx prototype/src/screens/CalendarFeedSheet.css prototype/src/screens/AccountSection.tsx
E2E: #ajustes|teclado
COMMIT: feat(calendario): enlazar la agenda con Google y Apple desde Ajustes
PATCH:
PRE:

Contrato CON-09 (final de `CONTRACTS.md`). Diseño cerrado: aplícalo tal cual. No leas `REGLAS-UI.md`, no abras imágenes, sin git ni documentos. Si una prueba falla, corrige el código, nunca la aserción. Criterios: `frontend-director` (una acción principal, estados de carga y error, aviso antes de exponer datos), WCAG 4.1.3, `ui-spacing` (mismo eje que los campos de la hoja).

1. `core/calendarLinks.ts`, exacto:
```ts
/** Direcciones para suscribirse al calendario de casa (CON-09). `base` es el origen del servidor. */
export interface CalendarLinks { https: string; apple: string; google: string }
export function calendarLinks(base: string, path: string): CalendarLinks {
  const https = new URL(path, base).toString()
  const webcal = https.replace(/^https?:/, 'webcal:')
  return { https, apple: webcal, google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}` }
}
/** Google y Apple solo pueden leer una dirección pública con HTTPS. */
export const reachable = (https: string): boolean => {
  const u = new URL(https)
  return u.protocol === 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)
}
```
2. `core/calendarLinks.test.ts` (vitest): con base `https://casa.ejemplo.es` y `/calendar/abc.ics` da `https://casa.ejemplo.es/calendar/abc.ics`, `webcal://casa.ejemplo.es/calendar/abc.ics` y `https://calendar.google.com/calendar/r?cid=webcal%3A%2F%2Fcasa.ejemplo.es%2Fcalendar%2Fabc.ics`; una base `https://casa.ejemplo.es/api/` no deja `/api` (la ruta es absoluta); `reachable` es true para la primera y false para `http://casa.ejemplo.es/x`, `https://localhost/x` y `http://127.0.0.1:8787/x`.
3. `state/householdApi.ts`: en la interfaz `HouseholdApi` añade `calendarFeed(householdId: string): Promise<ApiResult<{ active: boolean; createdAt: string | null }>>`, `createCalendarFeed(householdId: string): Promise<ApiResult<{ path: string }>>` y `deleteCalendarFeed(householdId: string): Promise<ApiResult<null>>`; y sus tres métodos, con el mismo estilo, contra `/households/${encodeURIComponent(householdId)}/calendar-feed` con `GET`, `POST` (cuerpo `{}`) y `DELETE`.
4. `screens/CalendarFeedSheet.tsx`, exacto salvo ajustes de tipos:
```tsx
import { useEffect, useState } from 'react'
import { calendarLinks, reachable } from '../core/calendarLinks'
import type { HouseholdApi } from '../state/householdApi'
import { Sheet } from '../ui'
import './CalendarFeedSheet.css'

/** Enlace privado para ver la agenda de casa en Google Calendar o Apple Calendario (CON-09). */
export function CalendarFeedSheet({ open, api, householdId, base, onClose }: { open: boolean; api: HouseholdApi; householdId: string; base: string; onClose: () => void }) {
  const [active, setActive] = useState<boolean | null>(null)
  const [path, setPath] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [said, setSaid] = useState('')

  useEffect(() => {
    if (!open) return
    let live = true
    void api.calendarFeed(householdId).then((r) => {
      if (!live) return
      if (r.ok) setActive(r.data.active)
      else setError(r.error)
    })
    return () => { live = false }
  }, [open, api, householdId])

  const close = () => { setPath(''); setError(''); setSaid(''); setActive(null); onClose() }
  const create = async () => {
    if (busy) return
    setBusy(true); setError(''); setSaid('')
    const r = await api.createCalendarFeed(householdId)
    setBusy(false)
    if (!r.ok) { setError(r.error); return }
    setPath(r.data.path); setActive(true); setSaid('Enlace creado.')
  }
  const remove = async () => {
    if (busy) return
    setBusy(true); setError(''); setSaid('')
    const r = await api.deleteCalendarFeed(householdId)
    setBusy(false)
    if (!r.ok) { setError(r.error); return }
    setPath(''); setActive(false); setSaid('Enlace desactivado.')
  }
  const links = path ? calendarLinks(base, path) : null
  const copy = async () => {
    if (!links) return
    try { await navigator.clipboard.writeText(links.https); setSaid('Enlace copiado.') } catch { setError('No se ha podido copiar. Mantén pulsado el enlace para copiarlo.') }
  }

  return (
    <Sheet open={open} title="Calendario en Google y Apple" onCancel={close} onConfirm={active === null || links ? undefined : () => void create()} confirmLabel={busy ? 'Creando…' : active ? 'Crear otro enlace' : 'Crear enlace'}>
      <div className="cfeed">
        <p>Verás los eventos de casa en tu calendario, también los tuyos de «Solo yo». Se cambian aquí; allí solo se leen.</p>
        {active === null && !error && <p className="cfeed-mu" aria-busy="true">Comprobando…</p>}
        {links && (
          <>
            <a className="cfeed-btn strong" href={links.apple}>Añadir a Apple Calendario</a>
            <a className="cfeed-btn" href={links.google} target="_blank" rel="noreferrer">Añadir a Google Calendar</a>
            <button type="button" tabIndex={0} className="cfeed-btn" onClick={() => void copy()}>Copiar enlace</button>
            <code className="cfeed-url">{links.https}</code>
            {!reachable(links.https) && <p className="cfeed-mu">Este servidor es de pruebas: Google no puede leerlo hasta que la app esté publicada.</p>}
          </>
        )}
        {active && !links && <p>Tienes un enlace activo. Por seguridad no se puede volver a ver: si creas otro, el anterior deja de funcionar.</p>}
        <p className="cfeed-mu">Es un enlace secreto: quien lo tenga verá esos eventos. Google puede tardar alrededor de un día en mostrar los cambios. Lo que ya hayan descargado no se borra al desactivarlo.</p>
        {active && <button type="button" tabIndex={0} className="cfeed-btn danger" disabled={busy} onClick={() => void remove()}>Desactivar enlace</button>}
        {error && <p className="hint form-error" role="alert">{error}</p>}
        <p className="vh" role="status">{said}</p>
      </div>
    </Sheet>
  )
}
```
5. `screens/CalendarFeedSheet.css` (busca antes con grep que `.cfeed` no exista):
```css
.cfeed{display:grid;gap:var(--sp-3);padding:0 var(--sp-4) var(--sp-4)}
.cfeed p{margin:0;line-height:1.45;text-wrap:pretty}
.cfeed .cfeed-mu{color:var(--muted);font-size:14px}
.cfeed-btn{display:flex;align-items:center;justify-content:center;min-height:50px;padding:0 var(--sp-5);border:0;border-radius:999px;background:var(--surface);color:var(--accent);box-shadow:inset 0 0 0 1.5px var(--line);font:600 16px var(--text);text-decoration:none;text-align:center}
.cfeed-btn.strong{background:var(--accent);color:var(--accent-fg);box-shadow:none}
.cfeed-btn.danger{color:var(--danger)}
.cfeed-btn:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.cfeed-url{padding:var(--sp-3);border-radius:var(--radius-sm);background:var(--fill);font-size:13px;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all}
```
6. `screens/AccountSection.tsx`: estado `const [feed, setFeed] = useState(false)`; tras `<PushRow …/>` añade `<ListRow title="Calendario en Google y Apple" subtitle="Ver la agenda de casa en tu calendario" link onClick={() => setFeed(true)} />`; y tras `<UsernameSheet …/>`, `<CalendarFeedSheet open={feed} api={api} householdId={HOUSEHOLD.id} base={import.meta.env.VITE_SYNC_URL || location.origin} onClose={() => setFeed(false)} />`. Si `VITE_SYNC_URL` es relativa, `new URL(import.meta.env.VITE_SYNC_URL || '/', location.origin).origin`.

Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 4 líneas (no lo escribas en ningún archivo) y la última debe ser exactamente:
ESTADO: HECHO
