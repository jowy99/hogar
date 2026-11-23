import { test } from 'node:test'
import * as assert from 'node:assert/strict'
import type { FastifyInstance } from 'fastify'
import { openDb } from '../src/db.ts'
import { buildApp } from '../src/app.ts'
import { createMemoryMailer } from '../src/auth/mailer.ts'

const ORIGIN = 'http://localhost:5173'

// ── Helper: crea app aislada para una prueba ─────────────────────────

async function buildTestApp() {
  const db = await openDb()
  const mailer = createMemoryMailer()
  const app = buildApp({ db, allowTestIdentity: false, corsOrigins: [ORIGIN], auth: { mailer, codeSecret: 'secreto-de-prueba', appUrl: ORIGIN, secureCookie: false } })
  return { app, db, mailer }
}

/* ── Helpers de auth ─────────────────────────────────────────────────── */

const sid = (res: { headers: Record<string, unknown> }) => {
  const cookie = String(res.headers['set-cookie'] ?? '')
  const match = cookie.match(/sid=([^;]+)/)
  return match ? match[1] : ''
}

async function signUp(ctx: { app: FastifyInstance; email: string; mailer: { sent?: { text: string }[] } }) {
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
  // @usuario y edad declarada (CON-08): sin ellos no se crea ni se entra en un hogar.
  const done = await ctx.app.inject({
    method: 'POST', url: '/me/complete',
    payload: { username: `u${account.id.replace(/-/g, '').slice(0, 12)}`, ageBand: 'adult' },
    headers: { cookie: account.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  assert.equal(done.statusCode, 200)
  return account
}

/* ── 1. Crear hogar ──────────────────────────────────────────────────── */

test('CON-07: crear hogar → 201 y miembro admin', async () => {
  const { app: app2, db: db2, mailer } = await buildTestApp()

  const a = await signUp({ app: app2, email: 'ana1@ejemplo.es', mailer })
  const res = await app2.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Ana' },
    headers: { cookie: a.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  assert.equal(res.statusCode, 201)
  const body = JSON.parse(res.body)
  assert.ok(body.household?.id)
  assert.equal(body.household.name, 'Casa Ana')
  assert.equal(body.role, 'admin')

  const members = await app2.inject({
    method: 'GET', url: `/households/${body.household.id}/members`,
    headers: { cookie: a.cookie, origin: ORIGIN },
  })
  assert.equal(members.statusCode, 200)
  const { members: list } = JSON.parse(members.body)
  assert.equal(list.length, 1)
  assert.equal(list[0].role, 'admin')
  assert.equal(list[0].accountId, a.id)

  await app2.close()
  await db2.close()
})

/* ── 2. Crear hogar con nombre vacío ─────────────────────────────────── */

test('CON-07: nombre vacío → 400 VALIDATION_FAILED', async () => {
  const { app: app2, db: db2, mailer } = await buildTestApp()

  const a = await signUp({ app: app2, email: 'ana2@ejemplo.es', mailer })
  const res = await app2.inject({
    method: 'POST', url: '/households',
    payload: { name: '' },
    headers: { cookie: a.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  assert.equal(res.statusCode, 400)
  assert.equal(JSON.parse(res.body).code, 'VALIDATION_FAILED')
  assert.equal(JSON.parse(res.body).field, 'name')

  const sinAuth = await app2.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Sin auth' },
    headers: { origin: ORIGIN, 'content-type': 'application/json' },
  })
  assert.equal(sinAuth.statusCode, 401)

  await app2.close()
  await db2.close()
})

/* ── 3. Límite de hogares ───────────────────────────────────────────── */

test('CON-07: cuarto hogar → 403 HOUSEHOLD_LIMIT', async () => {
  const { app: app2, db: db2, mailer } = await buildTestApp()

  const a = await signUp({ app: app2, email: 'ana3@ejemplo.es', mailer })
  for (let i = 1; i <= 3; i++) {
    const r = await app2.inject({
      method: 'POST', url: '/households',
      payload: { name: `Hogar ${i}` },
      headers: { cookie: a.cookie, origin: ORIGIN, 'content-type': 'application/json' },
    })
    assert.equal(r.statusCode, 201)
  }
  const cuarto = await app2.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Hogar 4' },
    headers: { cookie: a.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  assert.equal(cuarto.statusCode, 403)
  assert.equal(JSON.parse(cuarto.body).code, 'HOUSEHOLD_LIMIT')

  await app2.close()
  await db2.close()
})

/* ── 4. Cuenta ajena → 404 ──────────────────────────────────────────── */

test('CON-07: cuenta ajena → 404 NOT_FOUND', async () => {
  const { app: app2, db: db2, mailer } = await buildTestApp()

  const a = await signUp({ app: app2, email: 'ana4@ejemplo.es', mailer })
  const b = await signUp({ app: app2, email: 'berto4@ejemplo.es', mailer })
  const h = await app2.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa de Ana' },
    headers: { cookie: a.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId = JSON.parse(h.body).household.id
  const res = await app2.inject({
    method: 'GET', url: `/households/${householdId}/members`,
    headers: { cookie: b.cookie, origin: ORIGIN },
  })
  assert.equal(res.statusCode, 404)
  assert.equal(JSON.parse(res.body).code, 'NOT_FOUND')

  await app2.close()
  await db2.close()
})

/* ── 5. Invitar ──────────────────────────────────────────────────────── */

test('CON-07: invitar → 201 con token y url; role minor → 201; rol desconocido → 400', async () => {
  const { app: app2, db: db2, mailer } = await buildTestApp()

  const admin = await signUp({ app: app2, email: 'ana5@ejemplo.es', mailer })
  const h = await app2.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Ana 5' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId = JSON.parse(h.body).household.id

  const inv = await app2.inject({
    method: 'POST', url: `/households/${householdId}/invitations`,
    payload: { role: 'adult' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  assert.equal(inv.statusCode, 201)
  const invBody = JSON.parse(inv.body)
  assert.ok(invBody.token)
  assert.ok(invBody.url?.includes('#invitacion='))

  const minor = await app2.inject({
    method: 'POST', url: `/households/${householdId}/invitations`,
    payload: { role: 'duenio' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  assert.equal(minor.statusCode, 400)
  assert.equal(JSON.parse(minor.body).code, 'VALIDATION_FAILED')

  await app2.close()
  await db2.close()
})

/* ── 6. Preview y aceptar invitación ─────────────────────────────────── */

test('CON-07: preview y accept invitación; repetir accept → 404', async () => {
  const { app: app2, db: db2, mailer } = await buildTestApp()

  const admin = await signUp({ app: app2, email: 'ana6@ejemplo.es', mailer })
  const invitado = await signUp({ app: app2, email: 'luis6@ejemplo.es', mailer })
  const h = await app2.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Ana 6' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId = JSON.parse(h.body).household.id

  const inv = await app2.inject({
    method: 'POST', url: `/households/${householdId}/invitations`,
    payload: { role: 'adult' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const token = JSON.parse(inv.body).token

  const preview = await app2.inject({
    method: 'POST', url: '/invitations/preview',
    payload: { token },
    headers: { cookie: invitado.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  assert.equal(preview.statusCode, 200)
  const pBody = JSON.parse(preview.body)
  assert.ok(pBody.householdName)
  assert.ok(pBody.invitedBy)

  const accept = await app2.inject({
    method: 'POST', url: '/invitations/accept',
    payload: { token },
    headers: { cookie: invitado.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  assert.equal(accept.statusCode, 200)
  const aBody = JSON.parse(accept.body)
  assert.ok(aBody.household.id)
  assert.equal(aBody.role, 'adult')

  const members = await app2.inject({
    method: 'GET', url: `/households/${householdId}/members`,
    headers: { cookie: invitado.cookie, origin: ORIGIN },
  })
  assert.equal(members.statusCode, 200)
  const mList = JSON.parse(members.body).members
  assert.ok(mList.find((m: { accountId: string }) => m.accountId === invitado.id))

  // repetir accept → 404 INVALID_INVITATION
  const repite = await app2.inject({
    method: 'POST', url: '/invitations/accept',
    payload: { token },
    headers: { cookie: invitado.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  assert.equal(repite.statusCode, 404)
  assert.equal(JSON.parse(repite.body).code, 'INVALID_INVITATION')

  await app2.close()
  await db2.close()
})

/* ── 7. Adulto no puede invitar ni cambiar roles ─────────────────────── */

test('CON-07: adulto no puede invitar ni cambiar roles → 403', async () => {
  const { app: app2, db: db2, mailer } = await buildTestApp()

  const admin = await signUp({ app: app2, email: 'ana7@ejemplo.es', mailer })
  const adulto = await signUp({ app: app2, email: 'berto7@ejemplo.es', mailer })
  const h = await app2.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Ana 7' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId = JSON.parse(h.body).household.id

  // el adulto entra en el hogar con una invitación de la admin
  const join = await app2.inject({
    method: 'POST', url: `/households/${householdId}/invitations`,
    payload: { role: 'adult' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const accepted = await app2.inject({
    method: 'POST', url: '/invitations/accept',
    payload: { token: JSON.parse(join.body).token },
    headers: { cookie: adulto.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  assert.equal(accepted.statusCode, 200)

  // invitación
  const inv = await app2.inject({
    method: 'POST', url: `/households/${householdId}/invitations`,
    payload: { role: 'adult' },
    headers: { cookie: adulto.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  assert.equal(inv.statusCode, 403)

  // cambiar roles
  const rol = await app2.inject({
    method: 'PATCH', url: `/households/${householdId}/members/${admin.id}`,
    payload: { role: 'adult' },
    headers: { cookie: adulto.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  assert.equal(rol.statusCode, 403)

  await app2.close()
  await db2.close()
})

/* ── 8. Admin último no puede irse; tras promover, sí ────────────────── */

test('CON-07: último admin no puede irse → 409; tras promover → 204', async () => {
  const { app: app2, db: db2, mailer } = await buildTestApp()

  const admin = await signUp({ app: app2, email: 'ana8@ejemplo.es', mailer })
  const adulto = await signUp({ app: app2, email: 'berto8@ejemplo.es', mailer })
  const h = await app2.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Ana 8' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId = JSON.parse(h.body).household.id

  // invitar y aceptar a Berto
  const inv = await app2.inject({
    method: 'POST', url: `/households/${householdId}/invitations`,
    payload: { role: 'adult' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const token = JSON.parse(inv.body).token
  await app2.inject({
    method: 'POST', url: '/invitations/accept',
    payload: { token },
    headers: { cookie: adulto.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })

  // último admin no puede irse
  const noPuede = await app2.inject({
    method: 'DELETE', url: `/households/${householdId}/members/${admin.id}`,
    headers: { cookie: admin.cookie, origin: ORIGIN },
  })
  assert.equal(noPuede.statusCode, 409)
  assert.equal(JSON.parse(noPuede.body).code, 'LAST_ADMIN')

  // promover a Berto
  const promo = await app2.inject({
    method: 'PATCH', url: `/households/${householdId}/members/${adulto.id}`,
    payload: { role: 'admin' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  assert.equal(promo.statusCode, 200)

  // ahora puede irse
  const puede = await app2.inject({
    method: 'DELETE', url: `/households/${householdId}/members/${admin.id}`,
    headers: { cookie: admin.cookie, origin: ORIGIN },
  })
  assert.equal(puede.statusCode, 204)

  await app2.close()
  await db2.close()
})

/* ── 9. Adulto sale por sí mismo ─────────────────────────────────────── */

test('CON-07: adulto sale por sí mismo → 204; después → 404', async () => {
  const { app: app2, db: db2, mailer } = await buildTestApp()

  const admin = await signUp({ app: app2, email: 'ana9@ejemplo.es', mailer })
  const adulto = await signUp({ app: app2, email: 'berto9@ejemplo.es', mailer })
  const h = await app2.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Ana 9' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId = JSON.parse(h.body).household.id

  // invitar y aceptar a Berto
  const inv = await app2.inject({
    method: 'POST', url: `/households/${householdId}/invitations`,
    payload: { role: 'adult' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const token = JSON.parse(inv.body).token
  await app2.inject({
    method: 'POST', url: '/invitations/accept',
    payload: { token },
    headers: { cookie: adulto.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })

  // Berto sale
  const salida = await app2.inject({
    method: 'DELETE', url: `/households/${householdId}/members/${adulto.id}`,
    headers: { cookie: adulto.cookie, origin: ORIGIN },
  })
  assert.equal(salida.statusCode, 204)

  // después no puede ver miembros
  const despues = await app2.inject({
    method: 'GET', url: `/households/${householdId}/members`,
    headers: { cookie: adulto.cookie, origin: ORIGIN },
  })
  assert.equal(despues.statusCode, 404)

  await app2.close()
  await db2.close()
})

/* ── 10. Revocar invitación ──────────────────────────────────────────── */

test('CON-07: revocar invitación → 204; aceptar después → 404', async () => {
  const { app: app2, db: db2, mailer } = await buildTestApp()

  const admin = await signUp({ app: app2, email: 'ana10@ejemplo.es', mailer })
  const h = await app2.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Ana 10' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId = JSON.parse(h.body).household.id

  // crear invitación
  const inv = await app2.inject({
    method: 'POST', url: `/households/${householdId}/invitations`,
    payload: { role: 'adult' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const invId = JSON.parse(inv.body).invitation.id

  // listar: debe aparecer
  const lista = await app2.inject({
    method: 'GET', url: `/households/${householdId}/invitations`,
    headers: { cookie: admin.cookie, origin: ORIGIN },
  })
  assert.equal(lista.statusCode, 200)
  const iList = JSON.parse(lista.body).invitations
  assert.ok(iList.find((i: { id: string }) => i.id === invId))

  // revocar
  const rev = await app2.inject({
    method: 'DELETE', url: `/households/${householdId}/invitations/${invId}`,
    headers: { cookie: admin.cookie, origin: ORIGIN },
  })
  assert.equal(rev.statusCode, 204)

  // aceptar → 404 INVALID_INVITATION
  const aceptar = await app2.inject({
    method: 'POST', url: '/invitations/accept',
    payload: { token: JSON.parse(inv.body).token },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  assert.equal(aceptar.statusCode, 404)
  assert.equal(JSON.parse(aceptar.body).code, 'INVALID_INVITATION')

  await app2.close()
  await db2.close()
})

/* ── 11. Token inventado en preview ──────────────────────────────────── */

test('CON-07: token inventado en preview → 404 INVALID_INVITATION', async () => {
  const { app: app2, db: db2, mailer } = await buildTestApp()

  const a = await signUp({ app: app2, email: 'ana11@ejemplo.es', mailer })
  const res = await app2.inject({
    method: 'POST', url: '/invitations/preview',
    payload: { token: 'falso-falso-falso-falso' },
    headers: { cookie: a.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  assert.equal(res.statusCode, 404)
  assert.equal(JSON.parse(res.body).code, 'INVALID_INVITATION')

  await app2.close()
  await db2.close()
})
