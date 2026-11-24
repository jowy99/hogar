import { useEffect, useMemo, useState } from 'react'
import { createHouseholdApi, type HouseholdApi, type Me } from '../state/householdApi'
import { HOUSEHOLD } from '../state/store'
import { usernameShape } from '../core/entry'
import { FormRow, GroupedSection, ListRow, Sheet } from '../ui'
import { leaveToChooser } from './Entry'
import { CalendarFeedSheet } from './CalendarFeedSheet'

/** Cuenta real: @usuario, elegir hogar al abrir, cambiar de hogar y avisos en este dispositivo (CON-08). */
export function AccountSection({ me }: { me: Me['account'] | null }) {
  const api = useMemo(() => createHouseholdApi({ baseUrl: import.meta.env.VITE_SYNC_URL ?? '' }), [])
  const [error, setError] = useState('')
  const [ask, setAsk] = useState(me?.preferences.askHousehold !== false)
  const [renaming, setRenaming] = useState(false)
  const [feed, setFeed] = useState(false)
  const base = import.meta.env.VITE_SYNC_URL
    ? new URL(import.meta.env.VITE_SYNC_URL, location.origin).origin
    : location.origin
  if (!HOUSEHOLD.real || !me) return null

  const toggleAsk = (next: boolean) => {
    setAsk(next); setError('')
    void api.preferences({ askHousehold: next }).then((r) => { if (!r.ok) { setAsk(!next); setError(r.error) } })
  }
  return (
    <>
      <GroupedSection header="Tu cuenta" area="ajustes">
        <ListRow title={`@${me.username}`} subtitle="Tu nombre de usuario" link onClick={() => setRenaming(true)} />
        <label className="frow"><span>Preguntar en qué hogar entrar al abrir</span><input type="checkbox" checked={ask} onChange={(e) => toggleAsk(e.target.checked)} /></label>
        <PushRow api={api} onError={setError} />
        <ListRow title="Calendario en Google y Apple" subtitle="Ver la agenda de casa en tu calendario" link onClick={() => setFeed(true)} />
        <ListRow title="Cambiar de hogar" link onClick={leaveToChooser} />
      </GroupedSection>
      {error && <p className="hint form-error" role="alert">{error}</p>}
      <UsernameSheet open={renaming} current={me.username ?? ''} api={api} onClose={() => setRenaming(false)} />
      <CalendarFeedSheet open={feed} api={api} householdId={HOUSEHOLD.id} base={base} onClose={() => setFeed(false)} />
    </>
  )
}

function UsernameSheet({ open, current, api, onClose }: { open: boolean; current: string; api: HouseholdApi; onClose: () => void }) {
  const [text, setText] = useState(current)
  const [error, setError] = useState('')
  const save = async () => {
    const u = text.trim().replace(/^@/, '').toLowerCase()
    if (!usernameShape(u)) { setError('Usa de 3 a 20 letras sin tilde, números o guion bajo, empezando por letra.'); return }
    if (u === current) { onClose(); return }
    const r = await api.changeUsername(u)
    if (r.ok) location.reload()
    else setError(r.error)
  }
  return (
    <Sheet open={open} title="Nombre de usuario" onCancel={() => { setText(current); setError(''); onClose() }} onConfirm={() => void save()}>
      <div className="group"><FormRow label="@"><input value={text} autoCapitalize="none" spellCheck={false} maxLength={20} aria-label="Nombre de usuario" aria-invalid={!!error} onChange={(e) => { setText(e.target.value); setError('') }} /></FormRow></div>
      {error && <p className="hint form-error" role="alert">{error}</p>}
      <p className="hint">Solo se puede cambiar una vez cada 30 días. El anterior queda reservado para que nadie se haga pasar por ti.</p>
    </Sheet>
  )
}

const supportsPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
/** La clave VAPID llega en base64url. */
const toBytes = (b64: string) => Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(b64.length / 4) * 4, '=')), (c) => c.charCodeAt(0))

function PushRow({ api, onError }: { api: HouseholdApi; onError: (t: string) => void }) {
  const [reg, setReg] = useState<ServiceWorkerRegistration | null>(null)
  const [on, setOn] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!supportsPush()) return
    void navigator.serviceWorker.getRegistration().then(async (r) => {
      if (!r) return
      setReg(r)
      setOn(!!(await r.pushManager.getSubscription()))
    })
  }, [])
  if (!reg) return null

  const toggle = async (next: boolean) => {
    onError(''); setBusy(true)
    try {
      const sub = await reg.pushManager.getSubscription()
      if (!next) {
        if (sub) { await api.removePush(sub.endpoint); await sub.unsubscribe() }
        setOn(false)
        return
      }
      if ((await Notification.requestPermission()) !== 'granted') { onError('Las notificaciones están bloqueadas en el navegador.'); return }
      const key = await api.pushKey()
      if (!key.ok) { onError('Este servidor no tiene notificaciones activadas.'); return }
      const fresh = sub ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(key.data.publicKey) })
      const saved = await api.savePush(fresh.endpoint)
      if (!saved.ok) { onError(saved.error); return }
      setOn(true)
    } catch {
      onError('No se han podido activar las notificaciones en este dispositivo.')
    } finally { setBusy(false) }
  }
  return <label className="frow"><span>Notificaciones en este dispositivo</span><input type="checkbox" checked={on} disabled={busy} onChange={(e) => void toggle(e.target.checked)} /></label>
}
