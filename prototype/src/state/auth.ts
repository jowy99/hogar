import { normalizeEmail, emailError, passwordIssues, codeError, normalizeCode } from '../core/authValidation'
import { MEMBER_IDS } from '../core/ids'

export type AuthMethod = 'password' | 'code' | 'google' | 'apple'

export interface Session {
  accountId: string
  name: string
  email: string
  method: AuthMethod
  since: string
}

export type AuthResult = { ok: true; session: Session } | { ok: false; error: string }

export interface AuthProvider {
  loginWithPassword(email: string, password: string): Promise<AuthResult>
  requestCode(email: string): Promise<{ ok: true; demoCode?: string } | { ok: false; error: string }>
  /** `verify` confirma un registro: la cuenta se crea al comprobar el código (CON-06). */
  verifyCode(email: string, code: string, purpose?: 'login' | 'verify'): Promise<AuthResult>
  /** Pide el alta: no crea la cuenta ni abre sesión; envía un código para confirmar el correo. */
  register(input: { name: string; email: string; password: string }): Promise<{ ok: true; demoCode?: string } | { ok: false; error: string }>
  requestPasswordReset(email: string): Promise<{ ok: true }>
  /** Elige una contraseña nueva con el enlace del correo (`#restablecer=<token>`); abre sesión. */
  resetPassword(token: string, password: string): Promise<AuthResult>
  withProvider(p: 'google' | 'apple'): Promise<AuthResult>
  readonly googleEnabled: boolean
  readonly appleEnabled: boolean
}

export const SESSION_KEY = 'sesion'

function validaForma(s: Session): s is Session {
  return (
    typeof s === 'object' &&
    s !== null &&
    typeof s.accountId === 'string' &&
    typeof s.name === 'string' &&
    typeof s.email === 'string' &&
    typeof s.method === 'string' &&
    ['password', 'code', 'google', 'apple'].includes(s.method) &&
    typeof s.since === 'string'
  )
}

export function readSession(): Session | null {
  try {
    const json = globalThis.localStorage.getItem(SESSION_KEY)
    if (json === null) return null
    const s = JSON.parse(json)
    return validaForma(s) ? s : null
  } catch {
    return null
  }
}

export function saveSession(s: Session): void {
  try {
    globalThis.localStorage.setItem(SESSION_KEY, JSON.stringify(s))
  } catch {
    // sin almacenamiento persistente
  }
}

export function clearSession(): void {
  try {
    globalThis.localStorage.removeItem(SESSION_KEY)
  } catch {
    // sin almacenamiento persistente
  }
}

interface Codigo {
  hashed: string
  expira: number
  intentos: number
}

function hashSimple(s: string): string {
  let h = 0
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0
  }
  return String(h)
}

export function createMockAuth(opts?: { now?: () => number; random?: () => number }): AuthProvider {
  const now = opts?.now ?? (() => Date.now())
  const random = opts?.random ?? Math.random

  const cuentas = new Map<string, { name: string; password: string; accountId: string }>()
  const pendientes = new Map<string, { name: string; password: string }>()
  cuentas.set('ana@ejemplo.es', { name: 'Ana', password: 'una casa tranquila', accountId: MEMBER_IDS['member-ana'] })
  cuentas.set('leo@ejemplo.es', { name: 'Leo', password: 'una casa tranquila', accountId: MEMBER_IDS['member-leo'] })

  const codigos = new Map<string, Codigo>() // key: email
  const fallos = new Map<string, number>()  // key: email

  function creaSesion(accountId: string, name: string, email: string, method: AuthMethod): Session {
    return { accountId, name, email, method, since: new Date(now()).toISOString() }
  }

  return {
    async loginWithPassword(rawEmail, password) {
      const email = normalizeEmail(rawEmail)
      const err = emailError(email)
      if (err !== null) return { ok: false, error: err }

      const c = cuentas.get(email)
      if (!c || c.password !== password) {
        return { ok: false, error: 'Correo o contraseña incorrectos.' }
      }
      return { ok: true, session: creaSesion(c.accountId, c.name, email, 'password') }
    },

    async requestCode(rawEmail) {
      const email = normalizeEmail(rawEmail)
      const err = emailError(email)
      if (err !== null) return { ok: false, error: err }

      const existe = cuentas.has(email)
      const cifra = Math.floor(random() * 1000000)
        .toString()
        .padStart(6, '0')
      const expira = now() + 10 * 60 * 1000

      codigos.set(email, { hashed: hashSimple(cifra), expira, intentos: 0 })
      fallos.set(email, 0)

      if (existe) {
        return { ok: true, demoCode: cifra }
      }
      return { ok: true }
    },

    async verifyCode(rawEmail, rawCode, purpose = 'login') {
      const email = normalizeEmail(rawEmail)
      const err = emailError(email)
      if (err !== null) return { ok: false, error: err }

      const code = normalizeCode(rawCode)
      const codeErr = codeError(code)
      if (codeErr !== null) return { ok: false, error: codeErr }

      const registro = codigos.get(email)
      const intentosPrevios = fallos.get(email) ?? 0

      if (intentosPrevios >= 5) {
        return { ok: false, error: 'Código incorrecto o caducado.' }
      }

      if (!registro) {
        return { ok: false, error: 'Código incorrecto o caducado.' }
      }

      if (now() > registro.expira) {
        return { ok: false, error: 'Código incorrecto o caducado.' }
      }

      if (hashSimple(code) !== registro.hashed) {
        const nuevos = intentosPrevios + 1
        fallos.set(email, nuevos)
        if (nuevos >= 5) {
          codigos.delete(email)
        }
        return { ok: false, error: 'Código incorrecto o caducado.' }
      }

      // correcto
      codigos.delete(email)
      fallos.delete(email)

      const alta = pendientes.get(email)
      if (purpose === 'verify') {
        if (!alta) return { ok: false, error: 'Código incorrecto o caducado.' }
        pendientes.delete(email)
        const accountId = cuentas.get(email)?.accountId ?? crypto.randomUUID()
        cuentas.set(email, { name: alta.name, password: alta.password, accountId })
        return { ok: true, session: creaSesion(accountId, alta.name, email, 'password') }
      }
      const c = cuentas.get(email)
      if (c) {
        return { ok: true, session: creaSesion(c.accountId, c.name, email, 'code') }
      }

      // correo no registrado: sesión genérica
      return { ok: false, error: 'Código incorrecto o caducado.' }
    },

    async register({ name, email, password }) {
      const norm = normalizeEmail(email)
      const err = emailError(norm)
      if (err !== null) return { ok: false, error: err }

      if ((name ?? '').trim() === '') {
        return { ok: false, error: 'Escribe tu nombre.' }
      }

      const issues = passwordIssues(password, { email: norm, name: name ?? '' })
      if (issues.length > 0) return { ok: false, error: issues[0] }

      // Igual que el servidor: misma respuesta exista o no la cuenta; la cuenta nace al confirmar el código.
      if (cuentas.has(norm)) return { ok: true }
      const cifra = Math.floor(random() * 1000000).toString().padStart(6, '0')
      codigos.set(norm, { hashed: hashSimple(cifra), expira: now() + 10 * 60 * 1000, intentos: 0 })
      fallos.set(norm, 0)
      pendientes.set(norm, { name: name.trim(), password })
      return { ok: true, demoCode: cifra }
    },

    async requestPasswordReset() {
      return { ok: true }
    },

    async resetPassword() {
      return { ok: false, error: 'En la versión de prueba no se envían enlaces para cambiar la contraseña.' }
    },

    async withProvider(p) {
      if (p === 'google') {
        return { ok: true, session: creaSesion(MEMBER_IDS['member-ana'], 'Ana', 'ana@ejemplo.es', 'google') }
      }
      return { ok: false, error: 'Iniciar sesión con Apple estará disponible más adelante.' }
    },

    get googleEnabled() { return true },
    get appleEnabled() { return false },
  }
}
