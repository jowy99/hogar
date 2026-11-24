import { test } from 'node:test'
import * as assert from 'assert/strict'
import type { FastifyInstance } from 'fastify'
import { openDb } from '../src/db.ts'
import { buildApp } from '../src/app.ts'
import { createMemoryMailer } from '../src/auth/mailer.ts'

const ORIGIN = 'http://localhost:5173'

// ── Helper: crea app aislada para una prueba ─────────────────────────

async function buildTestApp() {
  const db = await openDb()
  const mailer = createMemoryMailer()
  const app = buildApp({ db, allowTestIdentity: false, corsOrigins: [ORIGIN], auth: { mailer, codeSecret: 'secreto-de-prueba', appUrl: ORIGIN, secureCookie: false, perIpMax: 1000 } })
  return { app, db, mailer }
}

/* ── Helpers de auth ─────────────────────────────────────────────────── */

const sid = (res: { headers: Record<string, unknown> }) => {
  const cookie = String(res.headers['set-cookie'] ?? '')
  const match = cookie.match(/sid=([^;]+)/)
  return match ? match[1] : ''
}

async function signUp(ctx: { app: FastifyInstance; email: string; mailer: { sent?: { text: string }[] }; complete?: boolean; ageBand?: 'adult' | 'teen'; username?: string }) {
  const reg = await ctx.app.inject({
    method: 'POST', url: '/auth/register',
    payload: { name: ctx.email.split('@')[0], email: ctx.email, password: 'una frase larga y segura' },
    headers: { origin: ORIGIN, 'content-type': 'application/json' },
  })
  assert.equal(reg.statusCode, 202)
  const code = ctx.mailer?.sent?.at(-1)?.text.match(/\d{6}/)?.[0] ?? ''
  const ok = await ctx.app.inject({
    method: 'POST', url: '/auth/code/verify',
    payload: { email: ctx.email, code, purpose: 'verify' },
    headers: { origin: ORIGIN, 'content-type': 'application/json' },
  })
  assert.equal(ok.statusCode, 200)
  const account = { cookie: `sid=${sid(ok)}`, id: JSON.parse(ok.body).account.id }
  if (ctx.complete !== false) {
    const done = await ctx.app.inject({
      method: 'POST', url: '/me/complete',
      payload: { username: ctx.username ?? `u${account.id.replace(/-/g, '').slice(0, 12)}`, ageBand: ctx.ageBand ?? 'adult' },
      headers: { cookie: account.cookie, origin: ORIGIN, 'content-type': 'application/json' },
    })
    assert.equal(done.statusCode, 200)
  }
  return account
}

/* ── Ayudante para llamadas HTTP ──────────────────────────────────────── */

const call = (app: FastifyInstance, cookie: string, method: 'GET' | 'POST' | 'PATCH' | 'DELETE', url: string, payload?: unknown, remoteAddress = '10.0.0.1') =>
  app.inject({ method, url, remoteAddress, headers: { cookie, origin: ORIGIN, ...(payload !== undefined ? { 'content-type': 'application/json' } : {}) }, ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}) })

/* ── Ayudante: crea un hogar con miembros y devuelve ids ──────────────── */

async function createHousehold(ctx: { app: FastifyInstance; db: any; creatorCookie: string; name?: string }) {
  const create = await call(ctx.app, ctx.creatorCookie, 'POST', '/households', { name: ctx.name ?? 'hogar prueba' })
  assert.equal(create.statusCode, 201)
  const body = JSON.parse(create.body)
  return body.household
}

async function addMember(ctx: { app: FastifyInstance; db: any; householdId: string; accountCookie: string; role?: 'admin' | 'adult' | 'minor' }) {
  const id = JSON.parse((await call(ctx.app, ctx.accountCookie, 'GET', '/me')).body).account.id
  await ctx.db.query(
    `INSERT INTO memberships (account_id, household_id, role) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
    [id, ctx.householdId, ctx.role ?? 'adult'],
  )
}

/* ── a. Ana crea enlace → 201, path valida; leer SIN cookie → 200 ────── */

test('CON-09a: Ana crea feed, 201 y path válido; lectura sin cookie 200', async () => {
  const { app, db, mailer } = await buildTestApp()
  const ana = await signUp({ app, email: 'ana@a.es', mailer, username: 'ana' })

  // Crear hogar
  const hh = await call(app, ana.cookie, 'POST', '/households', { name: 'hogar ana' })
  assert.equal(hh.statusCode, 201)
  const household = JSON.parse(hh.body).household

  // Ana es admin automáticamente al crear el hogar
  // Insertar evento de Ana
  const eventId = crypto.randomUUID()
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const dateStr = tomorrow.toISOString().slice(0, 10)
  await db.query(
    `INSERT INTO entities (id, household_id, type, version, data, deleted) VALUES ($1, $2, 'calendarEvent', 1, $3, false)`,
    [eventId, household.id, JSON.stringify({
      title: 'Cena familiar',
      date: dateStr,
      start: '20:00',
      end: '22:00',
      ownerId: ana.id,
      audience: { household: true, roles: ['admin', 'adult', 'minor'], accounts: [], excluded: [], onlyMe: false },
    })],
  )

  // Ana crea feed → 201
  const create = await call(app, ana.cookie, 'POST', `/households/${household.id}/calendar-feed`)
  assert.equal(create.statusCode, 201)
  const body = JSON.parse(create.body)
  assert.ok(body.path.match(/^\/calendar\/[A-Za-z0-9_-]{20,128}\.ics$/))

  // Leer SIN cookie → 200
  const feed = await call(app, '', 'GET', body.path)
  assert.equal(feed.statusCode, 200)
  assert.ok(feed.headers['content-type']?.includes('text/calendar'))
  assert.equal(feed.headers['cache-control'], 'private, no-store')
  assert.ok(feed.body.includes('Cena familiar'))

  await app.close(); await db.close()
})

/* ── b. Audiencia: onlyMe, excluded, compartido ──────────────────────── */

test('CON-09b: Audiencia filtra solo yo, excluido y compartido', async () => {
  const { app, db, mailer } = await buildTestApp()
  const ana = await signUp({ app, email: 'ana2@a.es', mailer, username: 'ana2' })
  const leo = await signUp({ app, email: 'leo2@a.es', mailer, username: 'leo2' })

  // Crear hogar
  const hh = await call(app, ana.cookie, 'POST', '/households', { name: 'hogar b' })
  const household = JSON.parse(hh.body).household

  // Ana es admin automáticamente; añadir Leo
  await db.query(
    `INSERT INTO memberships (account_id, household_id, role) VALUES ($1, $2, 'adult') ON CONFLICT DO NOTHING`,
    [leo.id, household.id],
  )

  // Evento solo yo de Ana
  const soloYo = crypto.randomUUID()
  const d1 = new Date(); d1.setDate(d1.getDate() + 1)
  await db.query(
    `INSERT INTO entities (id, household_id, type, version, data, deleted) VALUES ($1, $2, 'calendarEvent', 1, $3, false)`,
    [soloYo, household.id, JSON.stringify({
      title: 'Solo yo evento',
      date: d1.toISOString().slice(0, 10),
      start: '10:00',
      end: '11:00',
      ownerId: ana.id,
      audience: { household: false, roles: [], accounts: [], excluded: [], onlyMe: true },
    })],
  )

  // Evento con Leo excluido
  const excluido = crypto.randomUUID()
  const d2 = new Date(); d2.setDate(d2.getDate() + 2)
  await db.query(
    `INSERT INTO entities (id, household_id, type, version, data, deleted) VALUES ($1, $2, 'calendarEvent', 1, $3, false)`,
    [excluido, household.id, JSON.stringify({
      title: 'Excluido leo',
      date: d2.toISOString().slice(0, 10),
      start: '12:00',
      end: '13:00',
      ownerId: ana.id,
      audience: { household: true, roles: ['admin', 'adult', 'minor'], accounts: [], excluded: [leo.id], onlyMe: false },
    })],
  )

  // Evento compartido sin exclusiones
  const compartido = crypto.randomUUID()
  const d3 = new Date(); d3.setDate(d3.getDate() + 3)
  await db.query(
    `INSERT INTO entities (id, household_id, type, version, data, deleted) VALUES ($1, $2, 'calendarEvent', 1, $3, false)`,
    [compartido, household.id, JSON.stringify({
      title: 'Compartido',
      date: d3.toISOString().slice(0, 10),
      start: '14:00',
      end: '15:00',
      ownerId: ana.id,
      audience: { household: true, roles: ['admin', 'adult', 'minor'], accounts: [], excluded: [], onlyMe: false },
    })],
  )

  // Ana crea feed
  const anaCreate = await call(app, ana.cookie, 'POST', `/households/${household.id}/calendar-feed`)
  assert.equal(anaCreate.statusCode, 201)
  const anaPath = JSON.parse(anaCreate.body).path

  // Leo crea feed
  const leoCreate = await call(app, leo.cookie, 'POST', `/households/${household.id}/calendar-feed`)
  assert.equal(leoCreate.statusCode, 201)
  const leoPath = JSON.parse(leoCreate.body).path

  // Ana ve los 3
  const anaFeed = await call(app, '', 'GET', anaPath)
  assert.equal(anaFeed.statusCode, 200)
  assert.ok(anaFeed.body.includes('Solo yo evento'))
  assert.ok(anaFeed.body.includes('Excluido leo'))
  assert.ok(anaFeed.body.includes('Compartido'))

  // Leo solo ve 'Compartido'
  const leoFeed = await call(app, '', 'GET', leoPath)
  assert.equal(leoFeed.statusCode, 200)
  assert.ok(!leoFeed.body.includes('Solo yo evento'))
  assert.ok(!leoFeed.body.includes('Excluido leo'))
  assert.ok(leoFeed.body.includes('Compartido'))

  await app.close(); await db.close()
})

/* ── c. Recrear feed: viejo 404, nuevo 200 ───────────────────────────── */

test('CON-09c: Recrear feed, viejo 404, nuevo 200', async () => {
  const { app, db, mailer } = await buildTestApp()
  const ana = await signUp({ app, email: 'ana3@a.es', mailer, username: 'ana3' })

  const hh = await call(app, ana.cookie, 'POST', '/households', { name: 'hogar c' })
  const household = JSON.parse(hh.body).household

  // Ana es admin automáticamente; primer feed
  const first = await call(app, ana.cookie, 'POST', `/households/${household.id}/calendar-feed`)
  assert.equal(first.statusCode, 201)
  const firstPath = JSON.parse(first.body).path

  // Segundo feed
  const second = await call(app, ana.cookie, 'POST', `/households/${household.id}/calendar-feed`)
  assert.equal(second.statusCode, 201)
  const secondPath = JSON.parse(second.body).path

  // Distintos tokens
  assert.notEqual(firstPath, secondPath)

  // Viejo → 404
  const oldFeed = await call(app, '', 'GET', firstPath)
  assert.equal(oldFeed.statusCode, 404)

  // Nuevo → 200
  const newFeed = await call(app, '', 'GET', secondPath)
  assert.equal(newFeed.statusCode, 200)

  await app.close(); await db.close()
})

/* ── d. DELETE → 204, feed 404, GET active:false ─────────────────────── */

test('CON-09d: DELETE 204, feed 404, GET active:false', async () => {
  const { app, db, mailer } = await buildTestApp()
  const ana = await signUp({ app, email: 'ana4@a.es', mailer, username: 'ana4' })

  const hh = await call(app, ana.cookie, 'POST', '/households', { name: 'hogar d' })
  const household = JSON.parse(hh.body).household

  // Ana es admin automáticamente; crear feed
  const create = await call(app, ana.cookie, 'POST', `/households/${household.id}/calendar-feed`)
  assert.equal(create.statusCode, 201)
  const path = JSON.parse(create.body).path

  // DELETE → 204
  const del = await call(app, ana.cookie, 'DELETE', `/households/${household.id}/calendar-feed`)
  assert.equal(del.statusCode, 204)

  // Feed → 404
  const feed = await call(app, '', 'GET', path)
  assert.equal(feed.statusCode, 404)

  // GET status → active:false
  const status = await call(app, ana.cookie, 'GET', `/households/${household.id}/calendar-feed`)
  assert.equal(status.statusCode, 200)
  assert.equal(JSON.parse(status.body).active, false)

  await app.close(); await db.close()
})

/* ── e. Borrar membership de Leo → su feed 404 ───────────────────────── */

test('CON-09e: Borrar membership de Leo, su feed 404', async () => {
  const { app, db, mailer } = await buildTestApp()
  const ana = await signUp({ app, email: 'ana5@a.es', mailer, username: 'ana5' })
  const leo = await signUp({ app, email: 'leo5@a.es', mailer, username: 'leo5' })

  const hh = await call(app, ana.cookie, 'POST', '/households', { name: 'hogar e' })
  const household = JSON.parse(hh.body).household

  // Ana es admin automáticamente; añadir Leo
  await db.query(
    `INSERT INTO memberships (account_id, household_id, role) VALUES ($1, $2, 'adult') ON CONFLICT DO NOTHING`,
    [leo.id, household.id],
  )

  // Leo crea feed
  const leoCreate = await call(app, leo.cookie, 'POST', `/households/${household.id}/calendar-feed`)
  assert.equal(leoCreate.statusCode, 201)
  const leoPath = JSON.parse(leoCreate.body).path

  // Borrar membership de Leo
  await db.query(`DELETE FROM memberships WHERE account_id = $1 AND household_id = $2`, [leo.id, household.id])

  // Feed de Leo → 404
  const leoFeed = await call(app, '', 'GET', leoPath)
  assert.equal(leoFeed.statusCode, 404)

  // Ana aún puede
  const anaCreate = await call(app, ana.cookie, 'POST', `/households/${household.id}/calendar-feed`)
  assert.equal(anaCreate.statusCode, 201)

  await app.close(); await db.close()
})

/* ── f. Cuenta ajena → 404 en GET/POST/DELETE; sin cookie → 401 ──────── */

test('CON-09f: Cuenta ajena 404 en GET/POST/DELETE; sin cookie 401', async () => {
  const { app, db, mailer } = await buildTestApp()
  const ana = await signUp({ app, email: 'ana6@a.es', mailer, username: 'ana6' })
  const externo = await signUp({ app, email: 'externo@a.es', mailer, username: 'externo' })

  const hh = await call(app, ana.cookie, 'POST', '/households', { name: 'hogar f' })
  const household = JSON.parse(hh.body).household

  // Ana es admin automáticamente; GET ajeno → 404
  const get = await call(app, externo.cookie, 'GET', `/households/${household.id}/calendar-feed`)
  assert.equal(get.statusCode, 404)

  // POST ajeno → 404
  const post = await call(app, externo.cookie, 'POST', `/households/${household.id}/calendar-feed`)
  assert.equal(post.statusCode, 404)

  // DELETE ajeno → 404
  const del = await call(app, externo.cookie, 'DELETE', `/households/${household.id}/calendar-feed`)
  assert.equal(del.statusCode, 404)

  // Sin cookie → 401
  const noCookie = await app.inject({
    method: 'GET', url: `/households/${household.id}/calendar-feed`,
    headers: { origin: ORIGIN },
  })
  assert.equal(noCookie.statusCode, 401)

  await app.close(); await db.close()
})

/* ── g. token_hash no contiene token y mide 64 ────────────────────────── */

test('CON-09g: token_hash no contiene el token y mide 64', async () => {
  const { app, db, mailer } = await buildTestApp()
  const ana = await signUp({ app, email: 'ana7@a.es', mailer, username: 'ana7' })

  const hh = await call(app, ana.cookie, 'POST', '/households', { name: 'hogar g' })
  const household = JSON.parse(hh.body).household

  // Ana es admin automáticamente; crear feed
  const create = await call(app, ana.cookie, 'POST', `/households/${household.id}/calendar-feed`)
  assert.equal(create.statusCode, 201)
  const token = JSON.parse(create.body).path.match(/\/calendar\/([A-Za-z0-9_-]+)\.ics/)?.[1]
  assert.ok(token)

  const row = (await db.query('SELECT token_hash FROM calendar_feeds WHERE account_id = $1', [ana.id])) as { token_hash: string }[]
  assert.ok(row.length > 0)
  assert.equal(row[0].token_hash.length, 64)
  assert.notEqual(row[0].token_hash, token)
  assert.ok(!row[0].token_hash.includes(token))

  await app.close(); await db.close()
})

/* ── h. Evento borrado y >90 días no aparecen ────────────────────────── */

test('CON-09h: Evento borrado y >90 días no aparecen', async () => {
  const { app, db, mailer } = await buildTestApp()
  const ana = await signUp({ app, email: 'ana8@a.es', mailer, username: 'ana8' })

  const hh = await call(app, ana.cookie, 'POST', '/households', { name: 'hogar h' })
  const household = JSON.parse(hh.body).household

  // Ana es admin automáticamente

  // Evento borrado
  const borrado = crypto.randomUUID()
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1)
  await db.query(
    `INSERT INTO entities (id, household_id, type, version, data, deleted) VALUES ($1, $2, 'calendarEvent', 1, $3, true)`,
    [borrado, household.id, JSON.stringify({
      title: 'Evento borrado',
      date: tomorrow.toISOString().slice(0, 10),
      start: '10:00',
      end: '11:00',
      ownerId: ana.id,
      audience: { household: true, roles: ['admin', 'adult', 'minor'], accounts: [], excluded: [], onlyMe: false },
    })],
  )

  // Evento de hace 100 días
  const viejo = crypto.randomUUID()
  const oldDate = new Date(); oldDate.setDate(oldDate.getDate() - 100)
  await db.query(
    `INSERT INTO entities (id, household_id, type, version, data, deleted) VALUES ($1, $2, 'calendarEvent', 1, $3, false)`,
    [viejo, household.id, JSON.stringify({
      title: 'Evento viejo',
      date: oldDate.toISOString().slice(0, 10),
      start: '10:00',
      end: '11:00',
      ownerId: ana.id,
      audience: { household: true, roles: ['admin', 'adult', 'minor'], accounts: [], excluded: [], onlyMe: false },
    })],
  )

  // Evento válido
  const valido = crypto.randomUUID()
  const validDate = new Date(); validDate.setDate(validDate.getDate() + 5)
  await db.query(
    `INSERT INTO entities (id, household_id, type, version, data, deleted) VALUES ($1, $2, 'calendarEvent', 1, $3, false)`,
    [valido, household.id, JSON.stringify({
      title: 'Evento válido',
      date: validDate.toISOString().slice(0, 10),
      start: '12:00',
      end: '13:00',
      ownerId: ana.id,
      audience: { household: true, roles: ['admin', 'adult', 'minor'], accounts: [], excluded: [], onlyMe: false },
    })],
  )

  const create = await call(app, ana.cookie, 'POST', `/households/${household.id}/calendar-feed`)
  assert.equal(create.statusCode, 201)
  const path = JSON.parse(create.body).path

  const feed = await call(app, '', 'GET', path)
  assert.equal(feed.statusCode, 200)
  assert.ok(!feed.body.includes('Evento borrado'))
  assert.ok(!feed.body.includes('Evento viejo'))
  assert.ok(feed.body.includes('Evento válido'))

  await app.close(); await db.close()
})

/* ── i. 30 URLs inválidas → 429 ──────────────────────────────────────── */

test('CON-09i: 30 URLs inválidas, la 31 da 429', async () => {
  const { app, db, mailer } = await buildTestApp()
  const ana = await signUp({ app, email: 'ana9@a.es', mailer, username: 'ana9' })

  const hh = await call(app, ana.cookie, 'POST', '/households', { name: 'hogar i' })
  const household = JSON.parse(hh.body).household

  // Ana es admin automáticamente; 30 intentos fallidos desde la misma IP
  for (let i = 0; i < 30; i++) {
    const fake = await call(app, '', 'GET', `/calendar/invalidurl${i}abcdefghij.ics`, undefined, '10.0.0.99')
    assert.equal(fake.statusCode, 404)
  }

  // 31º → 429
  const limit = await call(app, '', 'GET', `/calendar/invalidurl31abcdefghij.ics`, undefined, '10.0.0.99')
  assert.equal(limit.statusCode, 429)
  assert.equal(limit.headers['retry-after'], '900')

  await app.close(); await db.close()
})
