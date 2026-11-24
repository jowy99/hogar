/** Enlace privado del calendario (CON-09). Las rutas de gestión exigen sesión (hook de app.ts); la de lectura, solo el token. */
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { canSee, type Entity } from '../access.ts'
import { randomToken, sha256Hex } from '../auth/crypto.ts'
import { createLimiter } from '../auth/rateLimit.ts'
import { roleIn } from '../households/store.ts'
import type { Db } from '../people/store.ts'
import { buildIcs, type FeedEvent } from './ics.ts'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const FILE_RE = /^([A-Za-z0-9_-]{20,128})\.ics$/
const QUARTER = 15 * 60 * 1000
const MAX_EVENTS = 2000
const DAYS_BACK = 90

export function registerCalendar(app: FastifyInstance, deps: { db: Db; now?: () => Date }) {
  const { db } = deps
  const now = deps.now ?? (() => new Date())
  const changes = createLimiter({ max: 10, windowMs: QUARTER })
  const reads = createLimiter({ max: 60, windowMs: QUARTER })
  const misses = createLimiter({ max: 30, windowMs: QUARTER })
  const me = (r: FastifyRequest) => (r.account as { id: string }).id
  const limited = (reply: FastifyReply, sec: number) => reply.status(429).header('retry-after', String(sec)).send({ code: 'RATE_LIMITED' })

  async function member(request: FastifyRequest, reply: FastifyReply): Promise<string | null> {
    const { id } = request.params as { id: string }
    if (UUID_RE.test(id) && (await roleIn(db, me(request), id))) return id
    await reply.status(404).send({ code: 'NOT_FOUND' })
    return null
  }

  app.get('/households/:id/calendar-feed', async (request, reply) => {
    const id = await member(request, reply)
    if (!id) return reply
    const rows = (await db.query('SELECT created_at FROM calendar_feeds WHERE account_id = $1 AND household_id = $2', [me(request), id])) as { created_at: Date }[]
    return reply.send({ active: rows.length > 0, createdAt: rows[0] ? new Date(rows[0].created_at).toISOString() : null })
  })

  app.post('/households/:id/calendar-feed', async (request, reply) => {
    const id = await member(request, reply)
    if (!id) return reply
    const hit = changes.hit(me(request))
    if (!hit.allowed) return limited(reply, hit.retryAfterSec)
    const token = randomToken()
    await db.query(
      `INSERT INTO calendar_feeds (account_id, household_id, token_hash) VALUES ($1, $2, $3)
       ON CONFLICT (account_id, household_id) DO UPDATE SET token_hash = EXCLUDED.token_hash, created_at = now()`,
      [me(request), id, sha256Hex(token)],
    )
    return reply.status(201).header('cache-control', 'no-store').send({ path: `/calendar/${token}.ics` })
  })

  app.delete('/households/:id/calendar-feed', async (request, reply) => {
    const id = await member(request, reply)
    if (!id) return reply
    await db.query('DELETE FROM calendar_feeds WHERE account_id = $1 AND household_id = $2', [me(request), id])
    return reply.status(204).send()
  })

  // Sin registro: la dirección lleva el secreto.
  app.get('/calendar/:file', { logLevel: 'silent' }, async (request, reply) => {
    reply.header('cache-control', 'private, no-store').header('x-content-type-options', 'nosniff').header('x-robots-tag', 'noindex').header('referrer-policy', 'no-referrer')
    const notFound = () => {
      const hit = misses.hit(request.ip)
      return hit.allowed ? reply.status(404).send({ code: 'NOT_FOUND' }) : limited(reply, hit.retryAfterSec)
    }
    const token = FILE_RE.exec((request.params as { file: string }).file)?.[1]
    if (!token) return notFound()
    const hash = sha256Hex(token)
    const feeds = (await db.query(
      'SELECT f.account_id, f.household_id, h.name FROM calendar_feeds f JOIN households h ON h.id = f.household_id WHERE f.token_hash = $1',
      [hash],
    )) as { account_id: string; household_id: string; name: string }[]
    const feed = feeds[0]
    // El rol se mira en cada lectura: quien sale del hogar deja de leerlo.
    const role = feed ? await roleIn(db, feed.account_id, feed.household_id) : null
    if (!feed || !role) return notFound()
    const hit = reads.hit(hash)
    if (!hit.allowed) return limited(reply, hit.retryAfterSec)
    const from = new Date(now().getTime() - DAYS_BACK * 86_400_000).toISOString().slice(0, 10)
    const rows = (await db.query(
      `SELECT id, version, data FROM entities WHERE household_id = $1 AND type = 'calendarEvent' AND deleted = false AND data->>'date' >= $2 ORDER BY data->>'date', id`,
      [feed.household_id, from],
    )) as { id: string; version: number; data: Entity['data'] }[]
    const events = rows
      .filter((r) => canSee({ accountId: feed.account_id, role }, { type: 'calendarEvent', data: r.data }))
      .slice(0, MAX_EVENTS)
      .map((r) => ({ ...(r.data as unknown as Omit<FeedEvent, 'id' | 'version'>), id: r.id, version: r.version }))
    return reply.header('content-type', 'text/calendar; charset=utf-8').header('content-disposition', 'inline; filename="hogar.ics"').send(buildIcs(feed.name, events, now()))
  })
}
