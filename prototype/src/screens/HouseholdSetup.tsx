import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { AuthLayout, Field } from './AuthScreen'
import { saveActiveHousehold, type ActiveHousehold } from '../state/household'
import { createHouseholdApi, type HouseholdApi, KINSHIP_LABEL, type Kinship, type MyRequest } from '../state/householdApi'
import './AuthScreen.css'

/** Token de una invitación a partir del enlace completo o del código pegado. */
export function invitationToken(raw: string): string {
  const text = raw.trim()
  const m = text.match(/[#&?]invitacion=([^&\s]+)/)
  return decodeURIComponent(m ? m[1] : text)
}

const ROLE_TEXT: Record<string, string> = { admin: 'administradora', adult: 'adulta', minor: 'menor' }

/** Normaliza el texto: quita espacios, guiones y comprueba si es un código de 12 caracteres alfanuméricos válidos. */
function isCodigo(raw: string): boolean {
  const clean = raw.replace(/[\s-]/g, '')
  if (clean.length !== 12) return false
  if (/invitacion=/i.test(clean)) return false
  return /^[2-9A-HJ-NP-TV-Za-hj-np-tv-z]{12}$/.test(clean)
}

export function HouseholdSetup({ api: given, onReady, onSignOut, isMinor, onCancel }: { api?: HouseholdApi; onReady: () => void; onSignOut: () => void; isMinor?: boolean; onCancel?: () => void }) {
  const api = useMemo(() => given ?? createHouseholdApi({ baseUrl: import.meta.env.VITE_SYNC_URL ?? '' }), [given])
  const fromLink = useMemo(() => (location.hash.includes('invitacion=') ? invitationToken(location.hash) : ''), [])
  const [mode, setMode] = useState<'choose' | 'create' | 'join'>(fromLink ? 'join' : 'choose')

  const done = (h: ActiveHousehold) => {
    saveActiveHousehold(h)
    if (location.hash.includes('invitacion=')) history.replaceState(null, '', location.pathname)
    onReady()
  }

  return (
    <AuthLayout tagline="Un hogar es el sitio que compartís: menú, compra, tareas y agenda.">
      {mode === 'choose' && (
        <>
          <header className="ahead"><h1>Tu hogar</h1><p>{isMinor ? 'Únete al de alguien que te haya invitado.' : 'Crea uno nuevo o únete al de alguien que te haya invitado.'}</p></header>
          <MyRequests api={api} onAccepted={onReady} />
          <div className="aform">
            {!isMinor && <button type="button" className="abtn primary" onClick={() => setMode('create')}>Crear un hogar</button>}
            <button type="button" className="abtn ghost" onClick={() => setMode('join')}>Tengo un enlace o un código</button>
          </div>
        </>
      )}
      {mode === 'create' && <Create api={api} done={done} back={() => setMode('choose')} />}
      {mode === 'join' && <Join api={api} initial={fromLink} isMinor={isMinor} done={done} back={() => setMode('choose')} />}
      <p className="afoot">
        <button type="button" className="alink" onClick={onSignOut}>Cerrar sesión</button>
        {onCancel && <button type="button" className="alink" onClick={onCancel}>Volver a mis hogares</button>}
      </p>
    </AuthLayout>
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

function Join({ api, initial, isMinor, done, back }: { api: HouseholdApi; initial: string; isMinor?: boolean; done: (h: ActiveHousehold) => void; back: () => void }) {
  const uid = useId()
  const [step, setStep] = useState<'input' | 'preview' | 'kinship' | 'request'>('input')
  const [input, setInput] = useState(initial)
  const [preview, setPreview] = useState<{ householdName: string; invitedBy: string; role: string } | null>(null)
  const [token, setToken] = useState('')
  const [kinship, setKinship] = useState<Kinship>('relative')
  const [role, setRole] = useState<'adult' | 'minor'>('adult')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const checkLink = async (raw: string) => {
    const t = invitationToken(raw)
    if (!t) { setError('Pega el enlace de la invitación.'); return }
    setBusy(true)
    try {
      const r = await api.preview(t)
      if (!r.ok) { setError(r.error); setPreview(null); return }
      setToken(t)
      setPreview(r.data)
      setError(null)
      setStep('preview')
    } finally { setBusy(false) }
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (initial) void checkLink(initial) }, [])

  const checkCode = async (raw: string) => {
    const t = raw.replace(/[\s-]/g, '')
    setToken(t)
    setStep('request')
    setError(null)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const raw = input.trim()
    if (!raw) { setError('Pega el enlace o el código.'); return }
    if (isCodigo(raw)) {
      await checkCode(raw)
    } else {
      await checkLink(raw)
    }
  }

  const acceptLink = async () => {
    setBusy(true)
    try {
      const r = await api.accept(token, kinship)
      if (!r.ok) { setError(r.error); return }
      done({ id: r.data.household.id, name: r.data.household.name, role: r.data.role as ActiveHousehold['role'] })
    } finally { setBusy(false) }
  }

  const requestJoin = async () => {
    setBusy(true)
    try {
      const targetRole = isMinor ? 'minor' : role
      const r = await api.requestJoin(token, kinship, targetRole)
      if (!r.ok) { setError(r.error); return }
      back()
    } finally { setBusy(false) }
  }

  if (step === 'preview') {
    return (
      <>
        <header className="ahead"><h1>Unirte a {preview!.householdName}</h1><p>{preview!.invitedBy} te invita como persona {ROLE_TEXT[preview!.role] ?? preview!.role}.</p></header>
        <KinshipField uid={uid} value={kinship} onChange={setKinship} />
        <div className="aform">
          {error && <p className="afield-error" role="alert">{error}</p>}
          <button type="button" className="abtn primary" onClick={() => void acceptLink()} disabled={busy}>{busy ? 'Uniéndote…' : `Unirme a ${preview!.householdName}`}</button>
          <button type="button" className="abtn ghost" onClick={() => { setStep('input'); setPreview(null) }} disabled={busy}>Volver</button>
        </div>
      </>
    )
  }

  if (step === 'request') {
    return (
      <>
        <header className="ahead"><h1>Pedir entrada</h1><p>Quien administra el hogar tiene que aceptarte.</p></header>
        <KinshipField uid={uid} value={kinship} onChange={setKinship} />
        {!isMinor && (
          <fieldset className="aage">
            <legend>Quiero entrar como</legend>
            <label><input type="radio" name="entry-role" checked={role === 'adult'} onChange={() => setRole('adult')} /> Persona adulta</label>
            <label><input type="radio" name="entry-role" checked={role === 'minor'} onChange={() => setRole('minor')} /> Menor</label>
          </fieldset>
        )}
        <div className="aform">
          {error && <p className="afield-error" role="alert">{error}</p>}
          <button type="button" className="abtn primary" onClick={() => void requestJoin()} disabled={busy}>{busy ? 'Enviando…' : 'Enviar solicitud'}</button>
          <button type="button" className="abtn ghost" onClick={() => { setStep('input') }} disabled={busy}>Volver</button>
        </div>
      </>
    )
  }

  return (
    <>
      <header className="ahead"><h1>Unirme a un hogar</h1><p>Con un enlace entras directamente. Con un código, quien administra el hogar tiene que aceptarte.</p></header>
      <form className="aform" onSubmit={handleSubmit} noValidate>
        <Field label="Enlace o código" id={`${uid}-link`} error={error}>
          <input id={`${uid}-link`} value={input} autoComplete="off" inputMode="text" aria-invalid={!!error} onChange={(e) => { setInput(e.target.value); setError(null) }} placeholder="Pega el enlace o introduce el código" />
        </Field>
        <button type="submit" className="abtn primary" disabled={busy}>{busy ? 'Comprobando…' : 'Continuar'}</button>
        <button type="button" className="abtn ghost" onClick={back} disabled={busy}>Volver</button>
      </form>
    </>
  )
}

function KinshipField({ uid, value, onChange }: { uid: string; value: Kinship; onChange: (k: Kinship) => void }) {
  const id = `${uid}-kinship`
  return (
    <Field label="¿Qué relación tienes con este hogar?" id={id}>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as Kinship)}>
        {Object.entries(KINSHIP_LABEL).map(([key, label]) => (
          <option key={key} value={key}>{label}</option>
        ))}
      </select>
    </Field>
  )
}

function MyRequests({ api, onAccepted }: { api: HouseholdApi; onAccepted: () => void }) {
  const [requests, setRequests] = useState<MyRequest[]>([])
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const called = useRef(false)
  // Solo cuenta una aceptación que ocurre mientras se espera: una antigua no debe sacar de esta pantalla.
  const waiting = useRef(new Set<string>())

  const load = async () => {
    const r = await api.myRequests()
    if (!r.ok) return
    setRequests(r.data)
    if (!called.current && r.data.some((q) => q.status === 'accepted' && waiting.current.has(q.id))) { called.current = true; onAccepted() }
    for (const q of r.data) if (q.status === 'pending') waiting.current.add(q.id)
  }

  useEffect(() => {
    void load()
    pollRef.current = setInterval(() => void load(), 15_000)
    const onVisible = () => { if (document.visibilityState === 'visible') void load() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [api])

  const recent = requests.filter((q) => q.status !== 'accepted').slice(0, 3)
  if (recent.length === 0) return null

  return (
    <div style={{ display: 'grid', gap: 'var(--sp-2)' }}>
      {recent.map((rq) => (
        <p key={rq.id} className="anotice">
          {rq.status === 'pending' && <>Solicitud enviada. Falta que la acepten.{' '}<button type="button" className="alink small" onClick={() => { api.cancelRequest(rq.id).then(() => void load()) }}>Cancelar</button></>}
          {rq.status === 'rejected' && 'No han aceptado tu solicitud.'}
          {rq.status === 'expired' && 'Tu solicitud ha caducado.'}
        </p>
      ))}
    </div>
  )
}
