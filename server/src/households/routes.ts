/**
 * Hogar, invitaciones y miembros (CON-07, REQ-06). Exigen sesión: el hook de identidad de app.ts deja la cuenta en request.account.
 * Quien no es miembro recibe NOT_FOUND (no se revela que el hogar existe); un miembro sin permiso, FORBIDDEN.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { createLimiter, type Limiter } from '../auth/rateLimit.ts'
import { findAccountById } from '../auth/store.ts'
import { createNotifier } from '../people/notify.ts'
import { kinshipOk, profileOf } from '../people/store.ts'
import type { NotifierDeps } from '../people/notify.ts'
import {
  acceptInvitation, countCreatedBy, countInvitationsSince, createHousehold, createInvitation, listInvitations, listMembers,
  previewInvitation, removeMember, renameHousehold, revokeInvitation, roleIn, setRole, type Role,
} from './store.ts'

type Db = { query: (text: string, params?: unknown[]) => Promise<unknown[]>; transaction?: <T>(fn: (tx: { query: (text: string, params?: unknown[]) => Promise<unknown[]> }) => Promise<T>) => Promise<T> }

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000
const INVITES_PER_DAY = 20

export interface HouseholdDeps {
  db: Db
  appUrl: string
  /** Hogares que puede crear una cuenta (derecho simulado de la beta, CON-05). */
  householdsPerAccount: number
  /** En modo de prueba local, las cuentas sin credenciales (fixtures) cuentan como verificadas. */
  allowTestIdentity: boolean
  invitationLimiter?: Limiter
  mailer?: NotifierDeps['mailer']
  pusher?: NotifierDeps['pusher']
}

const nameOk = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= 60
const inviteRole = (v: unknown): v is Role => v === 'admin' || v === 'adult' || v === 'minor'

export function registerHouseholds(app: FastifyInstance, deps: HouseholdDeps) {
  const { db } = deps
  const notify = createNotifier(deps)
  const limiter = deps.invitationLimiter ?? createLimiter({ max: 10, windowMs: 15 * 60 * 1000 })

  const me = (r: FastifyRequest) => (r.account as { id: string }).id
  const body = (r: FastifyRequest) => (r.body && typeof r.body === 'object' ? (r.body as Record<string, unknown>) : {})
  const fail = (reply: FastifyReply, status: number, code: string, extra: Record<string, unknown> = {}) => reply.status(status).send({ code, ...extra })

  async function verified(accountId: string) {
    const a = await findAccountById(db, accountId)
    return a ? a.emailVerified : deps.allowTestIdentity
  }

  /** Sin @usuario ni edad declarada no se crea ni se entra en un hogar. Las cuentas de prueba sin credenciales, exentas. */
  async function incomplete(p: Awaited<ReturnType<typeof profileOf>>) {
    if (p?.username && p.ageBand) return false
    return !(deps.allowTestIdentity && p && !(await findAccountById(db, p.id)))
  }

  /** Rol de la cuenta en el hogar del parámetro, o responde NOT_FOUND / FORBIDDEN. */
  async function guard(request: FastifyRequest, reply: FastifyReply, need: 'member' | 'admin'): Promise<{ householdId: string; role: Role } | null> {
    const { id } = request.params as { id: string }
    if (!UUID_RE.test(id)) { await fail(reply, 404, 'NOT_FOUND'); return null }
    const role = await roleIn(db, me(request), id)
    if (!role) { await fail(reply, 404, 'NOT_FOUND'); return null }
    if (need === 'admin' && role !== 'admin') { await fail(reply, 403, 'FORBIDDEN'); return null }
    return { householdId: id, role }
  }

  app.post('/households', async (request, reply) => {
    const { name } = body(request)
    if (!nameOk(name)) return fail(reply, 400, 'VALIDATION_FAILED', { field: 'name' })
    // Quien declara menos de 18 años puede unirse a un hogar, pero no administrar uno propio.
    const p = await profileOf(db, me(request))
    if (await incomplete(p)) return fail(reply, 403, 'PROFILE_INCOMPLETE')
    if (p?.isMinor) return fail(reply, 403, 'MINOR_NOT_ALLOWED')
    if ((await countCreatedBy(db, me(request))) >= deps.householdsPerAccount) return fail(reply, 403, 'HOUSEHOLD_LIMIT')
    const household = await createHousehold(db, { accountId: me(request), name: name.trim() })
    return reply.status(201).send({ household, role: 'admin' })
  })

  app.get('/households/:id/members', async (request, reply) => {
    const g = await guard(request, reply, 'member')
    if (!g) return
    return reply.send({ members: await listMembers(db, g.householdId) })
  })

  app.patch('/households/:id', async (request, reply) => {
    const g = await guard(request, reply, 'admin')
    if (!g) return
    const { name } = body(request)
    if (!nameOk(name)) return fail(reply, 400, 'VALIDATION_FAILED', { field: 'name' })
    return reply.send({ household: await renameHousehold(db, g.householdId, name.trim()) })
  })

  app.post('/households/:id/invitations', async (request, reply) => {
    const g = await guard(request, reply, 'admin')
    if (!g) return
    const { role } = body(request)
    if (!inviteRole(role)) return fail(reply, 400, 'VALIDATION_FAILED', { field: 'role' })
    if (!(await verified(me(request)))) return fail(reply, 403, 'EMAIL_NOT_VERIFIED')
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000)
    if ((await countInvitationsSince(db, g.householdId, since)) >= INVITES_PER_DAY) return reply.status(429).header('retry-after', '3600').send({ code: 'RATE_LIMITED' })
    const inv = await createInvitation(db, { householdId: g.householdId, role, createdBy: me(request), ttlMs: INVITE_TTL_MS })
    const url = `${deps.appUrl.replace(/\/$/, '')}/#invitacion=${encodeURIComponent(inv.token)}`
    return reply.status(201).send({ invitation: { id: inv.id, role: inv.role, expiresAt: inv.expiresAt.toISOString() }, token: inv.token, url })
  })

  app.get('/households/:id/invitations', async (request, reply) => {
    const g = await guard(request, reply, 'admin')
    if (!g) return
    const list = await listInvitations(db, g.householdId)
    return reply.send({ invitations: list.map((i) => ({ ...i, expiresAt: i.expiresAt.toISOString() })) })
  })

  app.delete('/households/:id/invitations/:invId', async (request, reply) => {
    const g = await guard(request, reply, 'admin')
    if (!g) return
    const { invId } = request.params as { invId: string }
    if (!UUID_RE.test(invId) || !(await revokeInvitation(db, g.householdId, invId))) return fail(reply, 404, 'NOT_FOUND')
    return reply.status(204).send()
  })

  const tokenOf = (request: FastifyRequest) => {
    const { token } = body(request)
    return typeof token === 'string' && token.length > 0 && token.length <= 200 ? token : null
  }

  app.post('/invitations/preview', async (request, reply) => {
    const hit = limiter.hit(`inv:${me(request)}`)
    if (!hit.allowed) return reply.status(429).header('retry-after', String(hit.retryAfterSec)).send({ code: 'RATE_LIMITED' })
    const token = tokenOf(request)
    const p = token ? await previewInvitation(db, token) : null
    if (!p) return fail(reply, 404, 'INVALID_INVITATION')
    return reply.send({ householdName: p.householdName, invitedBy: p.invitedBy, role: p.role })
  })

  app.post('/invitations/accept', async (request, reply) => {
    const hit = limiter.hit(`inv:${me(request)}`)
    if (!hit.allowed) return reply.status(429).header('retry-after', String(hit.retryAfterSec)).send({ code: 'RATE_LIMITED' })
    const token = tokenOf(request)
    if (!token) return fail(reply, 404, 'INVALID_INVITATION')
    if (!(await verified(me(request)))) return fail(reply, 403, 'EMAIL_NOT_VERIFIED')
    const { kinship } = body(request)
    if (kinship !== undefined && !kinshipOk(kinship)) return fail(reply, 400, 'VALIDATION_FAILED', { field: 'kinship' })
    const p = await profileOf(db, me(request))
    if (await incomplete(p)) return fail(reply, 403, 'PROFILE_INCOMPLETE')
    const r = await acceptInvitation(db, { token, accountId: me(request), kinship: kinship ?? null, forceMinor: p?.isMinor ?? false })
    if (!r.ok) return r.reason === 'ALREADY_MEMBER' ? fail(reply, 409, 'ALREADY_MEMBER') : fail(reply, 404, 'INVALID_INVITATION')
    await notify.admins(r.household.id, 'joined', { name: p?.displayName ?? '', username: p?.username ?? null })
    return reply.send({ household: r.household, role: r.role })
  })

  app.patch('/households/:id/members/:accountId', async (request, reply) => {
    const g = await guard(request, reply, 'admin')
    if (!g) return
    const { accountId } = request.params as { accountId: string }
    const { role } = body(request)
    if (!inviteRole(role)) return fail(reply, 400, 'VALIDATION_FAILED', { field: 'role' })
    if (!UUID_RE.test(accountId)) return fail(reply, 404, 'NOT_FOUND')
    if (role !== 'minor' && (await profileOf(db, accountId))?.isMinor) return fail(reply, 400, 'MINOR_ROLE')
    const r = await setRole(db, g.householdId, accountId, role)
    if (r === 'NOT_FOUND') return fail(reply, 404, 'NOT_FOUND')
    if (r === 'LAST_ADMIN') return fail(reply, 409, 'LAST_ADMIN')
    const member = (await listMembers(db, g.householdId)).find((m) => m.accountId === accountId)
    return reply.send({ member })
  })

  app.delete('/households/:id/members/:accountId', async (request, reply) => {
    const { accountId } = request.params as { accountId: string }
    const self = accountId === me(request)
    const g = await guard(request, reply, self ? 'member' : 'admin')
    if (!g) return
    if (!UUID_RE.test(accountId)) return fail(reply, 404, 'NOT_FOUND')
    const r = await removeMember(db, g.householdId, accountId)
    if (r === 'NOT_FOUND') return fail(reply, 404, 'NOT_FOUND')
    if (r === 'LAST_ADMIN') return fail(reply, 409, 'LAST_ADMIN')
    // Sus elementos «Solo yo» de ese hogar dejan de existir: nadie más podía verlos (CON-01, revocación).
    await db.query(
      "UPDATE entities SET deleted = TRUE WHERE household_id = $1 AND data->>'ownerId' = $2 AND data->'audience'->>'onlyMe' = 'true'",
      [g.householdId, accountId],
    )
    return reply.status(204).send()
  })
}
