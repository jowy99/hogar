import type { AuthMethod, AuthProvider, AuthResult, Session } from './auth'

/** Acceso real contra el servidor (CON-06). La sesión viaja en la cookie `sid`; aquí solo se guarda quién es. */

const OFFLINE = 'No hay conexión. Vuelve a probar cuando tengas red.'
const GENERIC = 'Algo ha fallado. Vuelve a probar.'

const ERROR_TEXTS: Record<string, string> = {
  INVALID_CREDENTIALS: 'Correo o contraseña incorrectos.',
  INVALID_CODE: 'Código incorrecto o caducado.',
  REGISTRATION_FAILED: 'No se ha podido crear la cuenta. Si ya tienes una, entra o recupera la contraseña.',
  RATE_LIMITED: 'Demasiados intentos. Espera unos minutos y vuelve a probar.',
  INVALID_TOKEN: 'El enlace no es válido o ha caducado. Pide otro desde «¿Has olvidado la contraseña?».',
}

const FIELD_TEXTS: Record<string, string> = {
  password: 'La contraseña no cumple los requisitos.',
  email: 'Revisa el correo.',
  name: 'Escribe tu nombre.',
}

type Account = { id: string; name: string; email: string }
type Reply = { ok: true; data: unknown } | { ok: false; error: string }

export function errorText(body: unknown): string {
  if (typeof body !== 'object' || body === null) return GENERIC
  const { code, field } = body as { code?: unknown; field?: unknown }
  if (code === 'VALIDATION_FAILED' && typeof field === 'string' && FIELD_TEXTS[field]) return FIELD_TEXTS[field]
  return typeof code === 'string' && ERROR_TEXTS[code] ? ERROR_TEXTS[code] : GENERIC
}

export function createHttpAuth(opts: { baseUrl: string; fetchFn?: typeof fetch; now?: () => Date }): AuthProvider {
  const fetchImpl = opts.fetchFn ?? fetch
  const now = opts.now ?? (() => new Date())
  const baseUrl = opts.baseUrl.replace(/\/+$/, '')

  async function post(path: string, body: unknown): Promise<Reply> {
    let res: Response
    try {
      res = await fetchImpl(`${baseUrl}${path}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
    } catch {
      return { ok: false, error: OFFLINE }
    }
    let data: unknown = null
    try {
      const text = await res.text()
      data = text ? JSON.parse(text) : null
    } catch {
      data = null
    }
    return res.ok ? { ok: true, data } : { ok: false, error: errorText(data) }
  }

  async function signIn(path: string, body: unknown, method: AuthMethod): Promise<AuthResult> {
    const r = await post(path, body)
    if (!r.ok) return r
    const account = (r.data as { account?: Account } | null)?.account
    if (!account || typeof account.id !== 'string') return { ok: false, error: GENERIC }
    const session: Session = { accountId: account.id, name: account.name, email: account.email, method, since: now().toISOString() }
    return { ok: true, session }
  }

  return {
    loginWithPassword: (email, password) => signIn('/auth/login', { email, password }, 'password'),
    verifyCode: (email, code, purpose = 'login') => signIn('/auth/code/verify', { email, code, purpose }, purpose === 'verify' ? 'password' : 'code'),
    async register(input) {
      const r = await post('/auth/register', input)
      return r.ok ? { ok: true } : r
    },
    async requestCode(email) {
      const r = await post('/auth/code/request', { email, purpose: 'login' })
      return r.ok ? { ok: true } : r
    },
    async requestPasswordReset(email) {
      // La respuesta es la misma exista o no la cuenta; la pantalla no revela nada.
      await post('/auth/password/forgot', { email })
      return { ok: true }
    },
    resetPassword: (token, password) => signIn('/auth/password/reset', { token, password }, 'password'),
    withProvider: async () => ({ ok: false, error: 'Entrar con Google o Apple estará disponible más adelante.' }),
    // Hasta conectar Google Identity Services con el nonce del servidor (F-0005).
    googleEnabled: false,
    appleEnabled: false,
  }
}
