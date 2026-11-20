import { useId, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { codeError, emailError, normalizeCode, normalizeEmail, passwordIssues } from '../core/authValidation'
import { saveSession, type AuthProvider, type AuthResult } from '../state/auth'
import { defaultAuthProvider } from '../state/authProvider'
import './AuthScreen.css'

type View = 'login' | 'code' | 'register' | 'verify' | 'forgot' | 'reset'

const resetToken = () => { const m = location.hash.match(/restablecer=([^&]+)/); return m ? decodeURIComponent(m[1]) : '' }

/** Acceso al hogar: correo y contraseña, código por correo, Google o Apple. Proveedor simulado hasta conectar el servidor (DEC-06). */
export function AuthScreen({ provider, onSignedIn }: { provider?: AuthProvider; onSignedIn: () => void }) {
  const auth = useMemo(() => provider ?? defaultAuthProvider(), [provider])
  const [view, setView] = useState<View>(() => (resetToken() ? 'reset' : 'login'))
  const [email, setEmail] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [demo, setDemo] = useState<string | null>(null)

  const done = (r: AuthResult): string | null => {
    if (!r.ok) return r.error
    saveSession(r.session)
    onSignedIn()
    return null
  }
  const go = (v: View, msg: string | null = null) => { setNotice(msg); setView(v) }

  return (
    <AuthLayout>
      {view === 'login' && <Login auth={auth} email={email} setEmail={setEmail} notice={notice} done={done} go={go} />}
      {view === 'code' && <Code auth={auth} email={email} setEmail={setEmail} done={done} go={go} />}
      {view === 'register' && <Register auth={auth} email={email} setEmail={setEmail} done={done} go={go} onSent={(d) => { setDemo(d ?? null); go('verify') }} />}
      {view === 'verify' && <Code auth={auth} email={email} setEmail={setEmail} done={done} go={go} purpose="verify" initialDemo={demo} />}
      {view === 'forgot' && <Forgot auth={auth} email={email} setEmail={setEmail} go={go} />}
      {view === 'reset' && <Reset auth={auth} done={done} go={go} />}
    </AuthLayout>
  )
}

const DEMO = !import.meta.env.VITE_SYNC_URL
const area = (c: string) => ({ '--c': `var(--c-${c})` }) as React.CSSProperties

/** Logotipo: cuatro «imanes» con los colores de las áreas. */
export function BrandMark() {
  return (
    <span className="amark" aria-hidden="true">
      <i style={area('tareas')} /><i style={area('menu')} /><i style={area('compra')} /><i style={area('agenda')} />
    </span>
  )
}

/**
 * Marco de las pantallas de acceso y de hogar. Móvil: una columna con la marca arriba.
 * Escritorio: bloque centrado con el mensaje y una vista previa de la app a la izquierda y la tarjeta del formulario a la derecha.
 */
export function AuthLayout({ children, tagline = 'Comidas, compra, tareas y agenda de casa, en un solo sitio.' }: { children: ReactNode; tagline?: string }) {
  return (
    <div className="auth">
      <div className="auth-wrap">
        <aside className="auth-side" aria-hidden="true">
          <p className="abrand"><BrandMark /><span>Organizador del hogar</span></p>
          <p className="auth-tag">{tagline}</p>
          <p className="auth-sub">Para toda la casa, también sin conexión.</p>
          <div className="apreview">
            <div className="apcard" style={area('menu')}><span className="apk">Cena de hoy</span><b>Lentejas con verduras</b><span className="apm">4 raciones · 40 min</span></div>
            <div className="apcard" style={area('compra')}><span className="apk">Falta comprar</span><span className="appills"><em>Pan</em><em>Leche</em><em>Huevos</em><em>+3</em></span></div>
            <div className="apcard" style={area('tareas')}><span className="apk">Tareas</span><span className="aprow"><b>Limpiar el baño</b><span className="apav">L</span></span><span className="aprow"><b>Poner la lavadora</b><span className="apav">N</span></span></div>
          </div>
        </aside>
        <main className="auth-main">
          <p className="abrand auth-brand-m"><BrandMark /><span>Organizador del hogar</span></p>
          <div className="auth-card">{children}</div>
        </main>
      </div>
    </div>
  )
}

interface Common { auth: AuthProvider; email: string; setEmail: (v: string) => void }

export function Field({ label, error, hint, children, id, aside }: { label: string; error?: string | null; hint?: ReactNode; children: ReactNode; id: string; aside?: ReactNode }) {
  return (
    <div className="afield">
      {aside ? <div className="afield-top"><label htmlFor={id}>{label}</label>{aside}</div> : <label htmlFor={id}>{label}</label>}
      {children}
      {hint && !error && <p className="afield-hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="afield-error" id={`${id}-err`} role="alert">{error}</p>}
    </div>
  )
}

function Providers({ auth, done, setError }: { auth: AuthProvider; done: (r: AuthResult) => string | null; setError: (e: string | null) => void }) {
  const run = async (p: 'google' | 'apple') => setError(done(await auth.withProvider(p)))
  // Sin ningún proveedor activo no se muestra nada: ni botones que no funcionan ni el «o».
  if (!auth.googleEnabled && !auth.appleEnabled) return null
  return (
    <>
    <div className="aor"><span>o</span></div>
    <div className="aprov">
      {auth.googleEnabled && (
      <button type="button" className="abtn ghost" onClick={() => void run('google')}>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="alogo"><path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z" /><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z" /><path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7.1H2.1a11 11 0 0 0 0 9.9l3.7-2.8z" /><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z" /></svg>
        Continuar con Google
      </button>
      )}
      {auth.appleEnabled && (
        <button type="button" className="abtn ghost" onClick={() => void run('apple')}>
          <svg viewBox="0 0 24 24" aria-hidden="true" className="alogo apple"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7a4.5 4.5 0 0 0-3.6-1.9c-1.5-.2-3 .9-3.7.9-.8 0-2-.9-3.2-.8a4.8 4.8 0 0 0-4 2.4c-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8s1.9.8 3.2.8c1.3 0 2.1-1.2 2.9-2.4.9-1.3 1.3-2.6 1.3-2.7 0 0-2.4-1-2.3-4zM14 5.4c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.6 2.8-1.4z" /></svg>
          Continuar con Apple
        </button>
      )}
    </div>
    </>
  )
}

function Login({ auth, email, setEmail, notice, done, go }: Common & { notice: string | null; done: (r: AuthResult) => string | null; go: (v: View, msg?: string | null) => void }) {
  const uid = useId()
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    const eErr = emailError(email)
    if (eErr) { setError(eErr); return }
    if (!password) { setError('Escribe tu contraseña.'); return }
    setBusy(true)
    try { setError(done(await auth.loginWithPassword(normalizeEmail(email), password))) } finally { setBusy(false) }
  }
  return (
    <>
      <header className="ahead"><h1>Entra en tu hogar</h1></header>
      {DEMO && (
        <div className="ademo">
          <p><b>Demo:</b> prueba@ejemplo.es<br />probando la casa 2026</p>
          <button type="button" className="alink" onClick={() => { setEmail('prueba@ejemplo.es'); setPassword('probando la casa 2026'); setError(null) }}>Rellenar</button>
        </div>
      )}
      {notice && <p className="anotice" role="status">{notice}</p>}
      <form className="aform" onSubmit={submit} noValidate>
        <Field label="Correo" id={`${uid}-email`}>
          <input id={`${uid}-email`} type="email" autoComplete="username" inputMode="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(null) }} />
        </Field>
        <Field label="Contraseña" id={`${uid}-pw`} error={error} aside={<button type="button" className="alink small" onClick={() => go('forgot')}>¿La has olvidado?</button>}>
          <div className="apw">
            <input id={`${uid}-pw`} type={show ? 'text' : 'password'} autoComplete="current-password" value={password} aria-invalid={!!error} aria-describedby={error ? `${uid}-pw-err` : undefined} onChange={(e) => { setPassword(e.target.value); setError(null) }} />
            <button type="button" className="apw-show" aria-pressed={show} onClick={() => setShow((v) => !v)}>{show ? 'Ocultar' : 'Mostrar'}</button>
          </div>
        </Field>
        <button type="submit" className="abtn primary" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
        <button type="button" className="alink center" onClick={() => go('code')}>Entrar con un código por correo</button>
      </form>
      <Providers auth={auth} done={done} setError={setError} />
      <p className="afoot">¿Primera vez? <button type="button" className="alink" onClick={() => go('register')}>Crea tu cuenta</button></p>
    </>
  )
}

function Code({ auth, email, setEmail, done, go, purpose = 'login', initialDemo }: Common & { done: (r: AuthResult) => string | null; go: (v: View, msg?: string | null) => void; purpose?: 'login' | 'verify'; initialDemo?: string | null }) {
  const uid = useId()
  const confirming = purpose === 'verify'
  const [sent, setSent] = useState(confirming)
  const [demo, setDemo] = useState<string | null>(initialDemo ?? null)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const send = async (e?: FormEvent) => {
    e?.preventDefault()
    const eErr = emailError(email)
    if (eErr) { setError(eErr); return }
    setBusy(true)
    try {
      const r = await auth.requestCode(normalizeEmail(email))
      if (!r.ok) { setError(r.error); return }
      setSent(true); setError(null); setDemo(r.demoCode ?? null)
    } finally { setBusy(false) }
  }
  const verify = async (e: FormEvent) => {
    e.preventDefault()
    const cErr = codeError(code)
    if (cErr) { setError(cErr); return }
    setBusy(true)
    try { setError(done(await auth.verifyCode(normalizeEmail(email), normalizeCode(code), purpose))) } finally { setBusy(false) }
  }
  return (
    <>
      {confirming
        ? <header className="ahead"><h1>Confirma tu correo</h1><p>{`Hemos enviado un código de 6 cifras a ${normalizeEmail(email)}. Escríbelo para terminar de crear tu cuenta. Caduca en 10 minutos.`}</p></header>
        : <header className="ahead"><h1>Entra con un código</h1><p>{sent ? `Si ${normalizeEmail(email)} tiene cuenta, le hemos enviado un código de 6 cifras. Caduca en 10 minutos.` : 'Te enviamos un código de 6 cifras a tu correo. Sin contraseña.'}</p></header>}
      {!sent ? (
        <form className="aform" onSubmit={send} noValidate>
          <Field label="Correo" id={`${uid}-email`} error={error}>
            <input id={`${uid}-email`} type="email" autoComplete="username" inputMode="email" value={email} aria-invalid={!!error} onChange={(e) => { setEmail(e.target.value); setError(null) }} />
          </Field>
          <button type="submit" className="abtn primary" disabled={busy}>{busy ? 'Enviando…' : 'Enviar el código'}</button>
        </form>
      ) : (
        <form className="aform" onSubmit={verify} noValidate>
          {demo && <p className="anotice" role="status">Modo de prueba: el código es <b>{demo}</b>.</p>}
          <Field label="Código" id={`${uid}-code`} error={error}>
            <input id={`${uid}-code`} className="acode" autoComplete="one-time-code" inputMode="numeric" maxLength={9} value={code} aria-invalid={!!error} onChange={(e) => { setCode(e.target.value); setError(null) }} />
          </Field>
          <button type="submit" className="abtn primary" disabled={busy}>{busy ? 'Comprobando…' : confirming ? 'Crear la cuenta' : 'Entrar'}</button>
          {!confirming && <button type="button" className="abtn ghost" onClick={() => void send()} disabled={busy}>Enviar otro código</button>}
        </form>
      )}
      <p className="afoot">{confirming
        ? <>¿No te llega? Revisa el correo no deseado o <button type="button" className="alink" onClick={() => go('register')}>vuelve a pedirlo</button></>
        : <button type="button" className="alink" onClick={() => go('login')}>Volver a entrar con contraseña</button>}</p>
    </>
  )
}

function Register({ auth, email, setEmail, done, go, onSent }: Common & { done: (r: AuthResult) => string | null; go: (v: View, msg?: string | null) => void; onSent: (demoCode?: string) => void }) {
  const uid = useId()
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const issues = password ? passwordIssues(password, { email: normalizeEmail(email), name }) : []
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!name.trim()) { setError('Escribe tu nombre.'); return }
    const eErr = emailError(email)
    if (eErr) { setError(eErr); return }
    const pIssues = passwordIssues(password, { email: normalizeEmail(email), name })
    if (pIssues.length) { setError(pIssues[0]); return }
    setBusy(true)
    try {
      const r = await auth.register({ name: name.trim(), email: normalizeEmail(email), password })
      if (!r.ok) { setError(r.error); return }
      onSent(r.demoCode)
    } finally { setBusy(false) }
  }
  return (
    <>
      <header className="ahead"><h1>Crea tu cuenta</h1><p>Después podrás crear tu hogar o unirte al de alguien con una invitación.</p></header>
      <form className="aform" onSubmit={submit} noValidate>
        <Field label="Nombre" id={`${uid}-name`}>
          <input id={`${uid}-name`} autoComplete="given-name" value={name} onChange={(e) => { setName(e.target.value); setError(null) }} />
        </Field>
        <Field label="Correo" id={`${uid}-email`}>
          <input id={`${uid}-email`} type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(null) }} />
        </Field>
        <Field label="Contraseña" id={`${uid}-pw`} error={error} hint={issues.length ? issues[0] : 'Al menos 10 caracteres. Una frase que recuerdes es mejor que símbolos raros.'}>
          <div className="apw">
            <input id={`${uid}-pw`} type={show ? 'text' : 'password'} autoComplete="new-password" value={password} aria-describedby={`${uid}-pw-${error ? 'err' : 'hint'}`} aria-invalid={!!error} onChange={(e) => { setPassword(e.target.value); setError(null) }} />
            <button type="button" className="apw-show" aria-pressed={show} onClick={() => setShow((v) => !v)}>{show ? 'Ocultar' : 'Mostrar'}</button>
          </div>
        </Field>
        <button type="submit" className="abtn primary" disabled={busy}>{busy ? 'Enviando…' : 'Continuar'}</button>
      </form>
      <Providers auth={auth} done={done} setError={setError} />
      <p className="afoot">¿Ya tienes cuenta? <button type="button" className="alink" onClick={() => go('login')}>Entra</button></p>
    </>
  )
}

function Forgot({ auth, email, setEmail, go }: Common & { go: (v: View, msg?: string | null) => void }) {
  const uid = useId()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const eErr = emailError(email)
    if (eErr) { setError(eErr); return }
    setBusy(true)
    try {
      await auth.requestPasswordReset(normalizeEmail(email))
      go('login', `Si ${normalizeEmail(email)} tiene cuenta, recibirás un correo para cambiar la contraseña.`)
    } finally { setBusy(false) }
  }
  return (
    <>
      <header className="ahead"><h1>Recupera tu contraseña</h1><p>Te enviamos un enlace para elegir una nueva.</p></header>
      <form className="aform" onSubmit={submit} noValidate>
        <Field label="Correo" id={`${uid}-email`} error={error}>
          <input id={`${uid}-email`} type="email" autoComplete="username" inputMode="email" value={email} aria-invalid={!!error} onChange={(e) => { setEmail(e.target.value); setError(null) }} />
        </Field>
        <button type="submit" className="abtn primary" disabled={busy}>{busy ? 'Enviando…' : 'Enviar el enlace'}</button>
      </form>
      <p className="afoot"><button type="button" className="alink" onClick={() => go('login')}>Volver a entrar</button></p>
    </>
  )
}

function Reset({ auth, done, go }: { auth: AuthProvider; done: (r: AuthResult) => string | null; go: (v: View, msg?: string | null) => void }) {
  const uid = useId()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const issues = password ? passwordIssues(password, {}) : []
  const leave = () => { history.replaceState(null, '', location.pathname); go('login') }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    const pIssues = passwordIssues(password, {})
    if (pIssues.length) { setError(pIssues[0]); return }
    setBusy(true)
    try {
      const r = await auth.resetPassword(resetToken(), password)
      if (r.ok) history.replaceState(null, '', location.pathname)
      setError(done(r))
    } finally { setBusy(false) }
  }
  return (
    <>
      <header className="ahead"><h1>Elige una contraseña nueva</h1><p>Al guardarla se cerrará la sesión en tus otros dispositivos.</p></header>
      <form className="aform" onSubmit={submit} noValidate>
        <Field label="Contraseña nueva" id={`${uid}-pw`} error={error} hint={issues.length ? issues[0] : 'Al menos 10 caracteres. Una frase que recuerdes es mejor que símbolos raros.'}>
          <input id={`${uid}-pw`} type="password" autoComplete="new-password" value={password} aria-invalid={!!error} onChange={(e) => { setPassword(e.target.value); setError(null) }} />
        </Field>
        <button type="submit" className="abtn primary" disabled={busy}>{busy ? 'Guardando…' : 'Guardar y entrar'}</button>
      </form>
      <p className="afoot"><button type="button" className="alink" onClick={leave}>Volver a entrar</button></p>
    </>
  )
}
