import { useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { AuthLayout, Field } from './AuthScreen'
import { createHouseholdApi, type HouseholdApi } from '../state/householdApi'
import { suggestUsername, usernameShape } from '../core/entry'
import './AuthScreen.css'

export function AccountSetup({ api: given, name, onDone, onSignOut }: { api?: HouseholdApi; name: string; onDone: () => void; onSignOut: () => void }) {
  const api = useMemo(() => given ?? createHouseholdApi({ baseUrl: import.meta.env.VITE_SYNC_URL ?? '' }), [given])
  const uid = useId()
  const [username, setUsername] = useState(() => suggestUsername(name))
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [ageBand, setAgeBand] = useState<'adult' | 'teen' | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latest = useRef(0)

  const onChange = (e: FormEvent<HTMLInputElement>) => {
    const val = (e.target as HTMLInputElement).value.toLowerCase().replace(/^@/, '')
    setUsername(val)
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    setStatus(null)
    if (usernameShape(val)) {
      const id = ++latest.current
      timer.current = setTimeout(() => {
        api.usernameAvailable(val).then(r => {
          if (id !== latest.current) return
          if (!r.ok) return
          setStatus(r.data.available ? `@${val} está libre.` : `@${val} no está disponible.`)
        })
      }, 400)
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!usernameShape(username)) { setError('Usa de 3 a 20 letras sin tilde, números o guion bajo, empezando por letra.'); return }
    if (!ageBand) { setError('Elige tu edad.'); return }
    setBusy(true)
    try {
      const r = await api.complete(username, ageBand)
      if (!r.ok) {
        if (r.code === 'ALREADY_COMPLETE') { onDone(); return }
        setError(r.error)
        return
      }
      onDone()
    } finally { setBusy(false) }
  }

  return (
    <AuthLayout tagline="Tu nombre de usuario es único: así nadie te confunde con otra persona.">
      <header className="ahead"><h1>Completa tu cuenta</h1></header>
      <form className="aform" onSubmit={submit} noValidate>
        <Field label="Nombre de usuario" id={`${uid}-username`} error={error}>
          <div className="aatw">
            <span className="aat" aria-hidden="true">@</span>
            <input id={`${uid}-username`} value={username} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={20} aria-invalid={!!error} onChange={onChange} />
          </div>
        </Field>
        <p className="afield-hint">De 3 a 20 letras sin tilde, números o guion bajo.</p>
        {status && <p className="afield-hint" role="status">{status}</p>}
        <fieldset className="aage">
          <legend>Tu edad</legend>
          <label><input type="radio" name="age" value="adult" checked={ageBand === 'adult'} onChange={() => { setAgeBand('adult'); setError(null) }} />Tengo 18 años o más</label>
          <label><input type="radio" name="age" value="teen" checked={ageBand === 'teen'} onChange={() => { setAgeBand('teen'); setError(null) }} />Tengo entre 14 y 17 años</label>
        </fieldset>
        <p className="afield-hint">Si tienes menos de 14 años no puedes crear una cuenta: pide a una persona adulta de tu casa que te añada.</p>
        <button type="submit" className="abtn primary" disabled={busy}>{busy ? 'Guardando…' : 'Continuar'}</button>
      </form>
      <p className="afoot"><button type="button" className="alink" onClick={onSignOut}>Cerrar sesión</button></p>
    </AuthLayout>
  )
}
