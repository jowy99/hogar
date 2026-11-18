/** Reglas de entrada del acceso (CON-06). Mismas reglas que la app (prototype/src/core/authValidation.ts); aquí son las que mandan. */

const COMMON = new Set(['123456789012', 'contraseña', 'contrasena1', 'password123', 'qwertyuiop', '1234567890', 'iloveyou123', 'holahola123'])

export const normalizeEmail = (raw: unknown): string => (typeof raw === 'string' ? raw.trim().toLowerCase() : '')

export function emailOk(email: string): boolean {
  // Sin espacios ni caracteres que un servicio de correo pueda leer como varias direcciones o un nombre.
  if (!email || email.length > 254 || /[\s,;<>"'()[\]\\]/.test(email)) return false
  const parts = email.split('@')
  if (parts.length !== 2) return false
  const [local, domain] = parts
  if (!local || !domain) return false
  const dot = domain.indexOf('.')
  return dot > 0 && dot < domain.length - 1 && !domain.endsWith('.')
}

export function passwordOk(pw: unknown, ctx: { email?: string; name?: string } = {}): pw is string {
  if (typeof pw !== 'string' || pw.length < 10 || pw.length > 128) return false
  const lower = pw.toLowerCase()
  if (COMMON.has(lower)) return false
  const local = ctx.email?.split('@')[0] ?? ''
  if (local.length >= 4 && lower.includes(local.toLowerCase())) return false
  const name = ctx.name?.trim() ?? ''
  if (name.length >= 4 && lower.includes(name.toLowerCase())) return false
  return true
}

export const nameOk = (name: unknown): name is string => typeof name === 'string' && name.trim().length > 0 && name.trim().length <= 80

export const codeOk = (code: unknown): code is string => typeof code === 'string' && /^\d{6}$/.test(code)
