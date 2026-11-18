/**
 * Acceso real (CON-06, DEC-06 opción A): correo y contraseña, código por correo, Google y Apple, sesiones en cookie.
 * Las respuestas de error no revelan si una cuenta existe.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { DUMMY_HASH, generateCode, hashPassword, hmacCode, verifyPassword } from './crypto.ts'
import { createLimiter, LIMITS, type Limiter } from './rateLimit.ts'
import {
  checkCode, consumeReset, createAccount, createReset, createSession, findAccountByEmail, findAccountById, findIdentity,
  findSession, linkIdentity, markVerified, revokeAllSessions, revokeSession, saveCode, setPassword, touchSession, type AccountRow,
} from './store.ts'
import type { Mailer } from './mailer.ts'
import type { IdTokenVerifier } from './oidc.ts'
import { codeOk, emailOk, nameOk, normalizeEmail, passwordOk } from './validate.ts'

type Db = { query: (text: string, params?: unknown[]) => Promise<unknown[]> }

export const SESSION_COOKIE = 'sid'
/** Nonce de un solo uso para Google y Apple (R-0001 F-0005): ata el token del proveedor a este navegador. */
export const NONCE_COOKIE = 'oidc_nonce'
const NONCE_TTL_SEC = 600
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000
const CODE_TTL_MS = 10 * 60 * 1000
const RESET_TTL_MS = 60 * 60 * 1000
const MAX_CODE_ATTEMPTS = 5

export interface AuthDeps {
  db: Db
  mailer: Mailer
  codeSecret: string
  /** URL pública de la app, para el enlace de restablecer contraseña. */
  appUrl: string
  secureCookie: boolean
  google?: IdTokenVerifier
  apple?: IdTokenVerifier
  /** Intentos por IP cada 15 minutos (20 por defecto). Solo se cambia fuera de producción, para las e2e. */
  perIpMax?: number
}

const publicAccount = (a: AccountRow) => ({ id: a.id, name: a.name, email: a.email, emailVerified: a.emailVerified })

export function readCookie(header: string | undefined, name: string): string | null {
  if (!header) return null
  for (const part of header.split(';')) {
    const i = part.indexOf('=')
    if (i < 0) continue
    if (part.slice(0, i).trim() !== name) continue
    try { return decodeURIComponent(part.slice(i + 1).trim()) } catch { return null }
  }
  return null
}

function setSessionCookie(reply: FastifyReply, token: string, expires: Date, secure: boolean) {
  reply.header('set-cookie', `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Expires=${expires.toUTCString()}${secure ? '; Secure' : ''}`)
}
function clearSessionCookie(reply: FastifyReply, secure: boolean) {
  reply.header('set-cookie', `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? '; Secure' : ''}`)
}

/** Cuenta de la sesión de la cookie, o null. Renueva la caducidad con el uso. */
export async function accountFromSession(db: Db, request: FastifyRequest): Promise<{ account: AccountRow; sessionId: string } | null> {
  const token = readCookie(request.headers.cookie, SESSION_COOKIE)
  if (!token) return null
  const session = await findSession(db, token)
  if (!session) return null
  const account = await findAccountById(db, session.accountId)
  if (!account) return null
  await touchSession(db, session.sessionId, SESSION_TTL_MS)
  return { account, sessionId: session.sessionId }
}

export function registerAuth(app: FastifyInstance, deps: AuthDeps, limits: { perEmail?: Limiter; perIp?: Limiter; codes?: Limiter } = {}) {
  const { db, mailer, codeSecret, secureCookie } = deps
  const perEmail = limits.perEmail ?? createLimiter(LIMITS.loginPerEmail)
  const perIp = limits.perIp ?? createLimiter({ ...LIMITS.loginPerIp, max: deps.perIpMax ?? LIMITS.loginPerIp.max })
  const codes = limits.codes ?? createLimiter(LIMITS.codePerEmail)

  app.addHook('onSend', async (request, reply, payload) => {
    if (request.url.startsWith('/auth/')) reply.header('cache-control', 'no-store')
    return payload
  })

  const body = (r: FastifyRequest) => (r.body && typeof r.body === 'object' ? (r.body as Record<string, unknown>) : {})
  const limited = (reply: FastifyReply, retryAfterSec: number) => reply.status(429).header('retry-after', String(retryAfterSec)).send({ code: 'RATE_LIMITED' })
  const invalid = (reply: FastifyReply, field: string) => reply.status(400).send({ code: 'VALIDATION_FAILED', field })

  async function startSession(reply: FastifyReply, request: FastifyRequest, account: AccountRow) {
    const { token, expiresAt } = await createSession(db, { accountId: account.id, ttlMs: SESSION_TTL_MS, userAgent: String(request.headers['user-agent'] ?? '').slice(0, 200) })
    setSessionCookie(reply, token, expiresAt, secureCookie)
  }

  async function sendCode(email: string, purpose: 'login' | 'verify', pending?: { name: string; passwordHash: string }) {
    const code = generateCode()
    await saveCode(db, { email, purpose, codeHash: hmacCode(codeSecret, email, code), ttlMs: CODE_TTL_MS, pending })
    const what = purpose === 'verify' ? 'confirmar tu correo' : 'entrar'
    await mailer.send({ to: email, subject: `Tu código: ${code}`, text: `Tu código para ${what} es ${code}. Caduca en 10 minutos. Si no lo has pedido, ignora este correo.` })
  }

  // Registro con contraseña: no crea la cuenta ni abre sesión hasta confirmar el código (R-0001 F-0001/F-0003).
  // La respuesta es la misma exista o no el correo.
  app.post('/auth/register', async (request, reply) => {
    const b = body(request)
    const email = normalizeEmail(b.email)
    if (!nameOk(b.name)) return invalid(reply, 'name')
    if (!emailOk(email)) return invalid(reply, 'email')
    if (!passwordOk(b.password, { email, name: b.name })) return invalid(reply, 'password')
    const ip = perIp.hit(`ip:${request.ip}`)
    if (!ip.allowed) return limited(reply, ip.retryAfterSec)
    const hit = codes.hit(`code:${email}`)
    if (!hit.allowed) return limited(reply, hit.retryAfterSec)
    const passwordHash = await hashPassword(b.password)
    const account = await findAccountByEmail(db, email)
    if (account?.emailVerified) {
      await mailer.send({ to: email, subject: 'Ya tienes una cuenta', text: 'Alguien ha intentado crear una cuenta con este correo, pero ya tienes una. Entra con tu contraseña o con un código, o cámbiala si no la recuerdas. Si no has sido tú, ignora este correo.' })
    } else {
      await sendCode(email, 'verify', { name: b.name.trim(), passwordHash })
    }
    return reply.status(202).send({ verification: 'sent' })
  })

  app.post('/auth/login', async (request, reply) => {
    const b = body(request)
    const email = normalizeEmail(b.email)
    if (!emailOk(email) || typeof b.password !== 'string') return reply.status(401).send({ code: 'INVALID_CREDENTIALS' })
    const ip = perIp.hit(`ip:${request.ip}`)
    if (!ip.allowed) return limited(reply, ip.retryAfterSec)
    // Por correo e IP: los fallos de un tercero no bloquean la entrada de la víctima desde su red (R-0001 F-0007).
    const mailKey = `email:${email}:${request.ip}`
    const mail = perEmail.hit(mailKey)
    if (!mail.allowed) return limited(reply, mail.retryAfterSec)
    const account = await findAccountByEmail(db, email)
    const ok = await verifyPassword(b.password, account?.passwordHash ?? null)
    if (!account || !ok || !account.emailVerified) return reply.status(401).send({ code: 'INVALID_CREDENTIALS' })
    perEmail.reset(mailKey)
    await startSession(reply, request, account)
    return reply.send({ account: publicAccount(account) })
  })

  app.post('/auth/code/request', async (request, reply) => {
    const b = body(request)
    const email = normalizeEmail(b.email)
    if (!emailOk(email)) return invalid(reply, 'email')
    const ip = perIp.hit(`ip:${request.ip}`)
    if (!ip.allowed) return limited(reply, ip.retryAfterSec)
    const hit = codes.hit(`code:${email}`)
    if (!hit.allowed) return limited(reply, hit.retryAfterSec)
    const account = await findAccountByEmail(db, email)
    if (account) await sendCode(email, 'login')
    return reply.status(202).send()
  })

  app.post('/auth/code/verify', async (request, reply) => {
    const b = body(request)
    const email = normalizeEmail(b.email)
    const purpose = b.purpose === 'verify' ? 'verify' : 'login'
    if (!emailOk(email) || !codeOk(b.code)) return reply.status(401).send({ code: 'INVALID_CODE' })
    const ip = perIp.hit(`ip:${request.ip}`)
    if (!ip.allowed) return limited(reply, ip.retryAfterSec)
    const tries = perEmail.hit(`verify:${email}`)
    if (!tries.allowed) return limited(reply, tries.retryAfterSec)
    const match = await checkCode(db, { email, purpose, codeHash: hmacCode(codeSecret, email, b.code), maxAttempts: MAX_CODE_ATTEMPTS })
    if (!match) return reply.status(401).send({ code: 'INVALID_CODE' })
    perEmail.reset(`verify:${email}`)

    let account = await findAccountByEmail(db, email)
    if (purpose === 'verify') {
      // Fin del registro: la contraseña es la que se eligió junto a este código, que solo recibe quien tiene el correo.
      if (!match.pendingPasswordHash || !match.pendingName) return reply.status(401).send({ code: 'INVALID_CODE' })
      if (!account) {
        account = await createAccount(db, { name: match.pendingName, email, passwordHash: match.pendingPasswordHash, verified: true })
      } else {
        await setPassword(db, account.id, match.pendingPasswordHash)
        if (!account.emailVerified) {
          await revokeAllSessions(db, account.id)
          await markVerified(db, account.id)
        }
      }
    } else {
      if (!account) return reply.status(401).send({ code: 'INVALID_CODE' })
      if (!account.emailVerified) {
        // Cuenta antigua sin verificar: quien demuestra tener el correo anula lo que hubiera puesto otro.
        await setPassword(db, account.id, null)
        await revokeAllSessions(db, account.id)
        await markVerified(db, account.id)
      }
    }
    await startSession(reply, request, account)
    return reply.send({ account: publicAccount({ ...account, emailVerified: true }) })
  })

  // La app pide un nonce, se lo pasa al proveedor y el token vuelve con él; el servidor lo compara con la cookie.
  // Un token robado o reenviado desde otro navegador no trae la cookie correspondiente.
  app.post('/auth/oauth/nonce', async (request, reply) => {
    const ip = perIp.hit(`ip:${request.ip}`)
    if (!ip.allowed) return limited(reply, ip.retryAfterSec)
    const nonce = randomBytes(32).toString('base64url')
    reply.header('set-cookie', `${NONCE_COOKIE}=${nonce}; Path=/auth/oauth; HttpOnly; SameSite=Lax; Max-Age=${NONCE_TTL_SEC}${secureCookie ? '; Secure' : ''}`)
    return reply.send({ nonce })
  })

  /** Google devuelve el nonce tal cual; Apple en apps nativas, su SHA-256 en hexadecimal. */
  const nonceMatches = (expected: string, got: string | undefined) => {
    if (!got) return false
    const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))
    return same(got, expected) || same(got, createHash('sha256').update(expected).digest('hex'))
  }

  const oauth = (provider: 'google' | 'apple') => async (request: FastifyRequest, reply: FastifyReply) => {
    const verify = provider === 'google' ? deps.google : deps.apple
    if (!verify) return reply.status(503).send({ code: 'PROVIDER_DISABLED' })
    const b = body(request)
    if (typeof b.idToken !== 'string' || b.idToken.length > 8192) return reply.status(401).send({ code: 'INVALID_TOKEN' })
    const expectedNonce = readCookie(request.headers.cookie, NONCE_COOKIE)
    // De un solo uso: se borra pase lo que pase.
    reply.header('set-cookie', `${NONCE_COOKIE}=; Path=/auth/oauth; HttpOnly; SameSite=Lax; Max-Age=0${secureCookie ? '; Secure' : ''}`)
    let id
    try { id = await verify(b.idToken) } catch { return reply.status(401).send({ code: 'INVALID_TOKEN' }) }
    if (!expectedNonce || !nonceMatches(expectedNonce, id.nonce)) return reply.status(401).send({ code: 'INVALID_TOKEN' })
    const email = normalizeEmail(id.email)
    if (!id.emailVerified || !emailOk(email)) return reply.status(401).send({ code: 'INVALID_TOKEN' })

    let created = false
    let account: AccountRow | null = null
    const linked = await findIdentity(db, provider, id.subject)
    if (linked) account = await findAccountById(db, linked)
    if (!account) {
      account = await findAccountByEmail(db, email)
      if (account && !account.emailVerified) {
        // Defensa contra el secuestro previo: alguien registró este correo sin verificarlo.
        await setPassword(db, account.id, null)
        await revokeAllSessions(db, account.id)
        await markVerified(db, account.id)
      }
      if (!account) {
        const name = typeof b.name === 'string' && nameOk(b.name) ? b.name.trim() : id.name ?? email.split('@')[0]
        account = await createAccount(db, { name, email, passwordHash: null, verified: true })
        created = true
      }
      await linkIdentity(db, provider, id.subject, account.id)
    }
    await startSession(reply, request, account)
    return reply.send({ account: publicAccount({ ...account, emailVerified: true }), created })
  }
  app.post('/auth/oauth/google', oauth('google'))
  app.post('/auth/oauth/apple', oauth('apple'))

  app.post('/auth/password/forgot', async (request, reply) => {
    const email = normalizeEmail(body(request).email)
    if (!emailOk(email)) return invalid(reply, 'email')
    const ip = perIp.hit(`ip:${request.ip}`)
    if (!ip.allowed) return limited(reply, ip.retryAfterSec)
    const hit = codes.hit(`reset:${email}`)
    if (!hit.allowed) return limited(reply, hit.retryAfterSec)
    const account = await findAccountByEmail(db, email)
    if (account) {
      const token = await createReset(db, account.id, RESET_TTL_MS)
      const link = `${deps.appUrl.replace(/\/$/, '')}/#restablecer=${encodeURIComponent(token)}`
      await mailer.send({ to: email, subject: 'Cambia tu contraseña', text: `Para elegir una contraseña nueva, abre este enlace en la próxima hora:\n${link}\nSi no lo has pedido, ignora este correo.` })
    }
    return reply.status(202).send()
  })

  app.post('/auth/password/reset', async (request, reply) => {
    const b = body(request)
    if (typeof b.token !== 'string' || b.token.length > 200) return reply.status(401).send({ code: 'INVALID_TOKEN' })
    // Una contraseña que no cumple no gasta el enlace.
    if (!passwordOk(b.password)) return invalid(reply, 'password')
    const ip = perIp.hit(`ip:${request.ip}`)
    if (!ip.allowed) return limited(reply, ip.retryAfterSec)
    const accountId = await consumeReset(db, b.token)
    const account = accountId ? await findAccountById(db, accountId) : null
    if (!account) return reply.status(401).send({ code: 'INVALID_TOKEN' })
    if (!passwordOk(b.password, { email: account.email, name: account.name })) return invalid(reply, 'password')
    await setPassword(db, account.id, await hashPassword(b.password))
    await markVerified(db, account.id)
    await revokeAllSessions(db, account.id)
    await startSession(reply, request, account)
    return reply.send({ account: publicAccount({ ...account, emailVerified: true }) })
  })

  app.post('/auth/logout', async (request, reply) => {
    const token = readCookie(request.headers.cookie, SESSION_COOKIE)
    if (token) await revokeSession(db, token)
    clearSessionCookie(reply, secureCookie)
    return reply.status(204).send()
  })

  app.get('/auth/session', async (request, reply) => {
    const s = await accountFromSession(db, request)
    if (!s) return reply.status(401).send({ code: 'UNAUTHENTICATED' })
    return reply.send({ account: publicAccount(s.account) })
  })
}
