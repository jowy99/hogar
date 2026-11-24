# TASK-026 (K2) · Servidor: enlace privado del calendario
FILES: server/migrations/007_calendar_feeds.sql server/src/calendar/routes.ts server/src/app.ts server/test/calendar-feed.test.ts
E2E:
CHECK: server
COMMIT: feat(calendario): enlace privado .ics por persona y hogar
PATCH:
PRE:

Contrato CON-09 en `CONTRACTS.md` (último apartado). Sin git ni documentos. No puedes ejecutar las pruebas del servidor: las pasa el lanzador. Si una prueba falla, corrige el código, nunca la aserción. Lee solo lo que se cita. Criterios `backend-engineer`: autorización por recurso, secretos con hash, 404 uniforme.

1. `server/migrations/007_calendar_feeds.sql`:
```sql
-- CON-09 · Enlace privado del calendario: uno por persona y hogar. El token solo se guarda con hash.
CREATE TABLE calendar_feeds (
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, household_id)
);
```
2. `server/src/calendar/routes.ts`, exacto (ajusta solo lo que exija TypeScript):
```ts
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
```
3. `server/src/app.ts`: importa `registerCalendar` de `./calendar/routes.ts`; llámalo con `registerCalendar(app, { db })` justo después de `registerPeople(...)`; y en el hook `onRequest` de identidad, en la línea que deja pasar `/auth/`, añade antes `if (request.method === 'GET' && request.url.startsWith('/calendar/')) return;`.
4. `server/test/calendar-feed.test.ts`: crea la app como `server/test/people-routes.test.ts` (copia sus ayudantes `buildTestApp`, `sid`, `signUp`, `call`, líneas 1-60). Inserta membresías y eventos directamente con `db.query` (tablas `memberships` y `entities`; mira las columnas en `server/migrations/001_base.sql` y `005_households.sql`). Pruebas, una por caso:
   a. Ana crea enlace → 201 y `path` cumple `/^\/calendar\/[A-Za-z0-9_-]{20,128}\.ics$/`; leerlo SIN cookie → 200, `content-type` `text/calendar; charset=utf-8`, `cache-control` `private, no-store`, cuerpo con el título de su evento.
   b. Audiencia: evento «Solo yo» de Ana (`onlyMe:true`) sale en el enlace de Ana y NO en el de Leo; evento del hogar con Leo en `excluded` sale en el de Ana y NO en el de Leo; uno del hogar sin exclusiones sale en los dos.
   c. Crear otra vez: el enlace viejo da 404 y el nuevo 200.
   d. DELETE → 204 y el enlace da 404; `GET /households/:id/calendar-feed` dice `active:false`.
   e. Al borrar la fila de `memberships` de Leo, su enlace da 404.
   f. Una cuenta ajena al hogar recibe 404 en GET, POST y DELETE; sin cookie, 401 en los tres.
   g. En la base, `token_hash` no contiene el token y mide 64 caracteres.
   h. Un evento borrado (`deleted=true`) y otro de hace más de 90 días no salen.
   i. Tras 30 direcciones inexistentes desde la misma IP, la siguiente da 429 con `retry-after`.

PISTA DEL DIRECTOR (causa de los 9 fallos): `POST /households` devuelve `{ household: { id, name }, role }`, no el hogar suelto. En la prueba, usa `const householdId = JSON.parse(hh.body).household.id` en todos los casos. Quien lo crea ya es admin: borra los INSERT de su membresía y los ayudantes `createHousehold` y `addMember`. Para Leo basta un INSERT en `memberships (account_id, household_id, role)` con su `id` de `signUp`. Los identificadores de `entities` deben ser UUID distintos en cada caso (`crypto.randomUUID()`). Las fechas: usa una calculada desde hoy, no fija.

Tu respuesta final es un mensaje de 4 líneas (no lo escribas en ningún archivo) y la última debe ser exactamente:
ESTADO: HECHO
