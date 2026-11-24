import { useEffect, useState } from 'react'
import { calendarLinks, reachable } from '../core/calendarLinks'
import type { HouseholdApi } from '../state/householdApi'
import { Sheet, BrandLogo, brandClass } from '../ui'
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
    <Sheet open={open} title="Tu calendario" onCancel={close} onConfirm={active === null || links ? undefined : () => void create()} confirmLabel={busy ? 'Creando…' : active ? 'Crear otro enlace' : 'Crear enlace'}>
      <div className="cfeed">
        <p>Verás los eventos de casa en tu calendario, también los tuyos de «Solo yo». Se cambian aquí; allí solo se leen.</p>
        {active === null && !error && <p className="cfeed-mu" aria-busy="true">Comprobando…</p>}
        {links && (
          <>
            <a className={brandClass('apple')} href={links.apple}><BrandLogo brand="apple" />Añadir a Apple Calendario</a>
            <a className={brandClass('google')} href={links.google} target="_blank" rel="noreferrer"><BrandLogo brand="google" />Añadir a Google Calendar</a>
            <div className="cfeed-link"><code>{links.https}</code><button type="button" tabIndex={0} aria-label="Copiar enlace" onClick={() => void copy()}>Copiar</button></div>
            {!reachable(links.https) && <p className="cfeed-mu">Este servidor es de pruebas: Google no puede leerlo hasta que la app esté publicada.</p>}
          </>
        )}
        {active && !links && <p>Tienes un enlace activo. Por seguridad no se puede volver a ver: si creas otro, el anterior deja de funcionar.</p>}
        <p className="cfeed-mu">Es secreto: quien lo tenga verá estos eventos. Google puede tardar alrededor de un día en actualizarse.</p>
        {active && <p className="cfeed-mu">Si lo desactivas, lo que ya se haya descargado no se borra.</p>}
        {active && <button type="button" tabIndex={0} className="cfeed-btn danger" disabled={busy} onClick={() => void remove()}>Desactivar enlace</button>}
        {error && <p className="hint form-error" role="alert">{error}</p>}
        <p className="cfeed-mu" role="status">{said}</p>
      </div>
    </Sheet>
  )
}
