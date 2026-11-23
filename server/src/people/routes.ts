/** Personas del hogar (CON-08): perfil, códigos, solicitudes, avisos y push. Exigen sesión (hook de identidad de app.ts). */
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { createLimiter } from '../auth/rateLimit.ts'
import type { Mailer } from '../auth/mailer.ts'
import { findAccountById } from '../auth/store.ts'
import { countInvitationsSince, roleIn } from '../households/store.ts'
import { createNotifier } from './notify.ts'
import { pushEndpointOk, type Pusher } from './push.ts'
import {
  cancelRequest, changeUsername, completeProfile, createCode, decideRequest, kinshipOk, markNoticesRead, mergePreferences, myRequests,
  normalizeCode, normalizeUsername, notices, pendingRequests, profileOf, removePush, requestJoin, savePush, USERNAME_COOLDOWN_MS,
  usernameFree, usernameOk, type Db,
} from './store.ts'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const INVITES_PER_DAY = 20
const QUARTER = 15 * 60 * 1000
export const THEMES = ['costa', 'bosque', 'lavanda', 'citrico', 'sorbete', 'oceano', 'azafran', 'oliva', 'cobalto'] as const

export interface PeopleDeps {
  db: Db
  mailer?: Mailer
  pusher?: Pusher
  appUrl: string
  allowTestIdentity: boolean
  /** Intentos de código por IP cada 15 minutos (30). Solo se cambia en pruebas. */
  codePerIp?: number
}

export function registerPeople(app: FastifyInstance, deps: PeopleDeps) {
  const { db } = deps
  const notify = createNotifier(deps)
  const codeByAccount = createLimiter({ max: 10, windowMs: QUARTER })
  const codeByIp = createLimiter({ max: deps.codePerIp ?? 30, windowMs: QUARTER })
  const lookups = createLimiter({ max: 30, windowMs: 60_000 })

  const me = (r: FastifyRequest) => (r.account as { id: string }).id
  const body = (r: FastifyRequest) => (r.body && typeof r.body === 'object' ? (r.body as Record<string, unknown>) : {})
  const fail = (reply: FastifyReply, status: number, code: string, extra: Record<string, unknown> = {}) => reply.status(status).send({ code, ...extra })
  const limited = (reply: FastifyReply, sec: number) => reply.status(429).header('retry-after', String(sec)).send({ code: 'RATE_LIMITED' })

  async function admin(request: FastifyRequest, reply: FastifyReply): Promise<string | null> {
    const { id } = request.params as { id: string }
    const role = UUID_RE.test(id) ? await roleIn(db, me(request), id) : null
    if (!role) { await fail(reply, 404, 'NOT_FOUND'); return null }
    if (role !== 'admin') { await fail(reply, 403, 'FORBIDDEN'); return null }
    return id
  }
  const verified = async (id: string) => (await findAccountById(db, id))?.emailVerified ?? deps.allowTestIdentity

  /* Perfil */
  app.get('/me/username-available', async (request, reply) => {
    const hit = lookups.hit(me(request))
    if (!hit.allowed) return limited(reply, hit.retryAfterSec)
    const u = normalizeUsername((request.query as { u?: unknown }).u)
    if (!usernameOk(u)) return reply.send({ username: u, valid: false, available: false })
    return reply.send({ username: u, valid: true, available: await usernameFree(db, u, me(request)) })
  })

  app.post('/me/complete', async (request, reply) => {
    const b = body(request)
    const u = normalizeUsername(b.username)
    if (!usernameOk(u)) return fail(reply, 400, 'VALIDATION_FAILED', { field: 'username' })
    if (b.ageBand !== 'adult' && b.ageBand !== 'teen') return fail(reply, 400, 'VALIDATION_FAILED', { field: 'ageBand' })
    const r = await completeProfile(db, me(request), u, b.ageBand)
    if (r === 'TAKEN') return fail(reply, 409, 'USERNAME_TAKEN')
    if (r === 'ALREADY_COMPLETE') return fail(reply, 409, 'ALREADY_COMPLETE')
    return reply.send({ username: u, ageBand: b.ageBand })
  })

  app.patch('/me/username', async (request, reply) => {
    const u = normalizeUsername(body(request).username)
    if (!usernameOk(u)) return fail(reply, 400, 'VALIDATION_FAILED', { field: 'username' })
    const r = await changeUsername(db, me(request), u)
    if (r === 'TAKEN') return fail(reply, 409, 'USERNAME_TAKEN')
    if (r === 'COOLDOWN') {
      const p = await profileOf(db, me(request))
      return fail(reply, 409, 'USERNAME_COOLDOWN', { availableAt: new Date((p?.usernameChangedAt?.getTime() ?? 0) + USERNAME_COOLDOWN_MS).toISOString() })
    }
    if (r !== 'OK') return fail(reply, 409, 'PROFILE_INCOMPLETE')
    return reply.send({ username: u })
  })

  app.patch('/me/preferences', async (request, reply) => {
    const b = body(request)
    const patch: Record<string, unknown> = {}
    if ('theme' in b) {
      if (!THEMES.includes(b.theme as (typeof THEMES)[number])) return fail(reply, 400, 'VALIDATION_FAILED', { field: 'theme' })
      patch.theme = b.theme
    }
    if ('mode' in b) {
      if (b.mode !== 'system' && b.mode !== 'light' && b.mode !== 'dark') return fail(reply, 400, 'VALIDATION_FAILED', { field: 'mode' })
      patch.mode = b.mode
    }
    if ('askHousehold' in b) {
      if (typeof b.askHousehold !== 'boolean') return fail(reply, 400, 'VALIDATION_FAILED', { field: 'askHousehold' })
      patch.askHousehold = b.askHousehold
    }
    return reply.send({ preferences: await mergePreferences(db, me(request), patch) })
  })

  /* Códigos */
  app.post('/households/:id/codes', async (request, reply) => {
    const id = await admin(request, reply)
    if (!id) return
    if (!(await verified(me(request)))) return fail(reply, 403, 'EMAIL_NOT_VERIFIED')
    if ((await countInvitationsSince(db, id, new Date(Date.now() - 24 * 60 * 60 * 1000))) >= INVITES_PER_DAY) return limited(reply, 3600)
    const c = await createCode(db, id, me(request))
    return reply.status(201).send({ code: { id: c.id, value: c.code, expiresAt: c.expiresAt.toISOString() } })
  })

  app.post('/join-requests', async (request, reply) => {
    // Cada intento cuenta, acierte o no: por cuenta y por IP, para que no sirva crear cuentas nuevas.
    const a = codeByAccount.hit(me(request))
    if (!a.allowed) return limited(reply, a.retryAfterSec)
    const i = codeByIp.hit(request.ip)
    if (!i.allowed) return limited(reply, i.retryAfterSec)
    const b = body(request)
    if (!kinshipOk(b.kinship)) return fail(reply, 400, 'VALIDATION_FAILED', { field: 'kinship' })
    if (b.role !== 'adult' && b.role !== 'minor') return fail(reply, 400, 'VALIDATION_FAILED', { field: 'role' })
    const p = await profileOf(db, me(request))
    if (!p?.username || !p.ageBand) return fail(reply, 403, 'PROFILE_INCOMPLETE')
    if (!(await verified(me(request)))) return fail(reply, 403, 'EMAIL_NOT_VERIFIED')
    const code = normalizeCode(b.code)
    const r = code
      ? await requestJoin(db, { code, accountId: p.id, kinship: b.kinship, role: p.isMinor ? 'minor' : b.role })
      : ({ ok: false, reason: 'INVALID' } as const)
    // Mal escrito, inexistente, caducado, anulado o ya usado: la misma respuesta.
    if (!r.ok) return r.reason === 'INVALID' ? fail(reply, 404, 'INVALID_CODE') : fail(reply, 409, r.reason)
    await notify.admins(r.householdId, 'join_request', { requestId: r.id, name: p.displayName, username: p.username })
    return reply.status(202).send({ request: { id: r.id, status: 'pending' } })
  })

  app.get('/me/join-requests', async (request, reply) => reply.send({ requests: await myRequests(db, me(request)) }))

  app.delete('/me/join-requests/:rid', async (request, reply) => {
    const { rid } = request.params as { rid: string }
    if (!UUID_RE.test(rid) || !(await cancelRequest(db, me(request), rid))) return fail(reply, 404, 'NOT_FOUND')
    return reply.status(204).send()
  })

  app.get('/households/:id/join-requests', async (request, reply) => {
    const id = await admin(request, reply)
    if (!id) return
    return reply.send({ requests: await pendingRequests(db, id) })
  })

  const decide = (accept: boolean) => async (request: FastifyRequest, reply: FastifyReply) => {
    const id = await admin(request, reply)
    if (!id) return
    const { rid } = request.params as { rid: string }
    const { role } = body(request)
    // Por esta vía nadie entra como administrador: si hace falta, se le nombra después.
    if (accept && role !== 'adult' && role !== 'minor') return fail(reply, 400, 'VALIDATION_FAILED', { field: 'role' })
    if (!UUID_RE.test(rid)) return fail(reply, 404, 'NOT_FOUND')
    const r = await decideRequest(db, { householdId: id, requestId: rid, adminId: me(request), accept, role: accept ? (role as 'adult' | 'minor') : undefined })
    if (!r.ok) return r.reason === 'MINOR_ROLE' ? fail(reply, 400, 'MINOR_ROLE') : fail(reply, 404, 'NOT_FOUND')
    await notify.one(r.accountId, id, accept ? 'request_accepted' : 'request_rejected')
    return reply.status(204).send()
  }
  app.post('/households/:id/join-requests/:rid/accept', decide(true))
  app.post('/households/:id/join-requests/:rid/reject', decide(false))

  /* Avisos */
  app.get('/me/notifications', async (request, reply) => reply.send({ notifications: await notices(db, me(request)) }))
  app.post('/me/notifications/read', async (request, reply) => { await markNoticesRead(db, me(request)); return reply.status(204).send() })

  /* Push */
  app.get('/push/key', async (_request, reply) => (deps.pusher ? reply.send({ publicKey: deps.pusher.publicKey }) : fail(reply, 503, 'PUSH_DISABLED')))
  app.post('/me/push', async (request, reply) => {
    const { endpoint } = body(request)
    if (!pushEndpointOk(endpoint)) return fail(reply, 400, 'VALIDATION_FAILED', { field: 'endpoint' })
    await savePush(db, me(request), endpoint)
    return reply.status(204).send()
  })
  app.delete('/me/push', async (request, reply) => {
    const { endpoint } = body(request)
    if (typeof endpoint === 'string') await removePush(db, me(request), endpoint)
    return reply.status(204).send()
  })
}
