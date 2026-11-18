import { useEffect, useId, useMemo, useState, type FormEvent } from 'react'
import { Field } from './AuthScreen'
import { saveActiveHousehold, type ActiveHousehold } from '../state/household'
import { createHouseholdApi, type HouseholdApi } from '../state/householdApi'
import './AuthScreen.css'

/** Token de una invitación a partir del enlace completo o del código pegado. */
export function invitationToken(raw: string): string {
  const text = raw.trim()
  const m = text.match(/[#&?]invitacion=([^&\s]+)/)
  return decodeURIComponent(m ? m[1] : text)
}

const ROLE_TEXT: Record<string, string> = { admin: 'administradora', adult: 'adulta', minor: 'menor' }

/**
 * Primer paso tras entrar con una cuenta nueva (CON-07): crear un hogar o unirse a uno con una invitación.
 * Si la app se abrió con un enlace `#invitacion=…`, empieza en «Unirme» con la invitación ya cargada.
 */
export function HouseholdSetup({ api: given, onReady, onSignOut }: { api?: HouseholdApi; onReady: () => void; onSignOut: () => void }) {
  const api = useMemo(() => given ?? createHouseholdApi({ baseUrl: import.meta.env.VITE_SYNC_URL ?? '' }), [given])
  const fromLink = useMemo(() => (location.hash.includes('invitacion=') ? invitationToken(location.hash) : ''), [])
  const [mode, setMode] = useState<'choose' | 'create' | 'join'>(fromLink ? 'join' : 'choose')

  const done = (h: ActiveHousehold) => {
    saveActiveHousehold(h)
    if (location.hash.includes('invitacion=')) history.replaceState(null, '', location.pathname)
    onReady()
  }

  return (
    <div className="auth">
      <aside className="auth-brand" aria-hidden="true">
        <span className="auth-mark">A</span>
        <p className="auth-tag">Un hogar es el sitio que compartís: menú, compra, tareas y agenda.</p>
      </aside>
      <main className="auth-main">
        <div className="auth-card">
          {mode === 'choose' && (
            <>
              <header className="ahead"><h1>Tu hogar</h1><p>Crea uno nuevo o únete al de alguien que te haya invitado.</p></header>
              <div className="aform">
                <button type="button" className="abtn primary" onClick={() => setMode('create')}>Crear un hogar</button>
                <button type="button" className="abtn ghost" onClick={() => setMode('join')}>Tengo una invitación</button>
              </div>
            </>
          )}
          {mode === 'create' && <Create api={api} done={done} back={() => setMode('choose')} />}
          {mode === 'join' && <Join api={api} initial={fromLink} done={done} back={() => setMode('choose')} />}
          <p className="afoot"><button type="button" className="alink" onClick={onSignOut}>Cerrar sesión</button></p>
        </div>
      </main>
    </div>
  )
}

function Create({ api, done, back }: { api: HouseholdApi; done: (h: ActiveHousehold) => void; back: () => void }) {
  const uid = useId()
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const n = name.trim()
    if (!n) { setError('Ponle un nombre a tu hogar.'); return }
    if (n.length > 60) { setError('Usa como mucho 60 caracteres.'); return }
    setBusy(true)
    try {
      const r = await api.create(n)
      if (!r.ok) { setError(r.error); return }
      done({ id: r.data.household.id, name: r.data.household.name, role: 'admin' })
    } finally { setBusy(false) }
  }
  return (
    <>
      <header className="ahead"><h1>Crear un hogar</h1><p>Podrás invitar a las demás personas desde Ajustes.</p></header>
      <form className="aform" onSubmit={submit} noValidate>
        <Field label="Nombre del hogar" id={`${uid}-name`} error={error} hint="Por ejemplo, «Casa de la playa» o «Piso de Lavapiés».">
          <input id={`${uid}-name`} value={name} maxLength={60} autoComplete="off" aria-invalid={!!error} onChange={(e) => { setName(e.target.value); setError(null) }} />
        </Field>
        <button type="submit" className="abtn primary" disabled={busy}>{busy ? 'Creando…' : 'Crear el hogar'}</button>
        <button type="button" className="abtn ghost" onClick={back} disabled={busy}>Volver</button>
      </form>
    </>
  )
}

function Join({ api, initial, done, back }: { api: HouseholdApi; initial: string; done: (h: ActiveHousehold) => void; back: () => void }) {
  const uid = useId()
  const [link, setLink] = useState(initial)
  const [preview, setPreview] = useState<{ householdName: string; invitedBy: string; role: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const check = async (raw: string) => {
    const token = invitationToken(raw)
    if (!token) { setError('Pega el enlace de la invitación.'); return }
    setBusy(true)
    try {
      const r = await api.preview(token)
      if (!r.ok) { setError(r.error); setPreview(null); return }
      setPreview(r.data); setError(null)
    } finally { setBusy(false) }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (initial) void check(initial) }, [])

  const accept = async () => {
    setBusy(true)
    try {
      const r = await api.accept(invitationToken(link))
      if (!r.ok) { setError(r.error); return }
      done({ id: r.data.household.id, name: r.data.household.name, role: r.data.role as ActiveHousehold['role'] })
    } finally { setBusy(false) }
  }

  if (preview) {
    return (
      <>
        <header className="ahead"><h1>Unirte a {preview.householdName}</h1><p>{preview.invitedBy} te invita como persona {ROLE_TEXT[preview.role] ?? preview.role}.</p></header>
        <div className="aform">
          {error && <p className="afield-error" role="alert">{error}</p>}
          <button type="button" className="abtn primary" onClick={() => void accept()} disabled={busy}>{busy ? 'Uniéndote…' : `Unirme a ${preview.householdName}`}</button>
          <button type="button" className="abtn ghost" onClick={() => { setPreview(null); back() }} disabled={busy}>Ahora no</button>
        </div>
      </>
    )
  }
  return (
    <>
      <header className="ahead"><h1>Unirme a un hogar</h1><p>Pega el enlace que te han enviado. Caduca a los 7 días y sirve una sola vez.</p></header>
      <form className="aform" onSubmit={(e) => { e.preventDefault(); void check(link) }} noValidate>
        <Field label="Enlace de la invitación" id={`${uid}-link`} error={error}>
          <input id={`${uid}-link`} value={link} autoComplete="off" inputMode="url" aria-invalid={!!error} onChange={(e) => { setLink(e.target.value); setError(null) }} />
        </Field>
        <button type="submit" className="abtn primary" disabled={busy}>{busy ? 'Comprobando…' : 'Ver la invitación'}</button>
        <button type="button" className="abtn ghost" onClick={back} disabled={busy}>Volver</button>
      </form>
    </>
  )
}
