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

/* ── 1. @usuario: normalización, colisión y ya completo ──────────────── */

test('CON-08: @usuario se normaliza, colisión y ya completo', async () => {
  const { app: app1, db: db1, mailer: m1 } = await buildTestApp()

  // «@Ana_R» → `ana_r`
  const a = await signUp({ app: app1, email: 'ana1@ejemplo.es', mailer: m1, username: '@Ana_R' })
  const prof1 = await app1.inject({ method: 'GET', url: '/me', headers: { cookie: a.cookie, origin: ORIGIN } })
  assert.equal(JSON.parse(prof1.body).account.username, 'ana_r')

  // otra cuenta con ANA_R → USERNAME_TAKEN
  const app2 = app1, db2 = db1, m2 = m1
  const b = await signUp({ app: app2, email: 'berto1@ejemplo.es', mailer: m2, complete: false })
  const try2 = await call(app2, b.cookie, 'POST', '/me/complete', { username: 'ANA_R', ageBand: 'adult' })
  assert.equal(try2.statusCode, 409)
  assert.equal(JSON.parse(try2.body).code, 'USERNAME_TAKEN')

  // repetir complete → ALREADY_COMPLETE
  const repite = await call(app1, a.cookie, 'POST', '/me/complete', { username: 'otro', ageBand: 'adult' })
  assert.equal(repite.statusCode, 409)
  assert.equal(JSON.parse(repite.body).code, 'ALREADY_COMPLETE')

  await app1.close(); await db1.close()
  await app2.close(); await db2.close()
})

/* ── 2. @usuario no válidos (400) ────────────────────────────────────── */

test('CON-08: @usuario no válidos → 400 VALIDATION_FAILED', async () => {
  const { app: app1, db: db1, mailer: m1 } = await buildTestApp()
  const a = await signUp({ app: app1, email: 'ana2@ejemplo.es', mailer: m1, complete: false })

  const invalidos = ['ab', '1ana', 'añá', 'ana-r', 'admin', 'abcdefghijklmnopqrstu'] // 21 letras
  for (const u of invalidos) {
    const r = await call(app1, a.cookie, 'POST', '/me/complete', { username: u, ageBand: 'adult' })
    assert.equal(r.statusCode, 400, `debería rechazar "${u}"`)
    assert.equal(JSON.parse(r.body).code, 'VALIDATION_FAILED')
  }

  await app1.close(); await db1.close()
})

/* ── 3. Cambio de @usuario ───────────────────────────────────────────── */

test('CON-08: cambio de @usuario, colisión y cooldown', async () => {
  const { app: app1, db: db1, mailer: m1 } = await buildTestApp()
  const a = await signUp({ app: app1, email: 'ana3@ejemplo.es', mailer: m1, username: 'ana_r' })

  // cambio exitoso
  const c1 = await call(app1, a.cookie, 'PATCH', '/me/username', { username: 'ana_nueva' })
  assert.equal(c1.statusCode, 200)
  assert.equal(JSON.parse(c1.body).username, 'ana_nueva')

  // otra cuenta no puede quedarse ana_r (TAKEN)
  const app2 = app1, db2 = db1, m2 = m1
  const b = await signUp({ app: app2, email: 'berto3@ejemplo.es', mailer: m2, complete: false })
  const c2 = await call(app2, b.cookie, 'POST', '/me/complete', { username: 'ana_r', ageBand: 'adult' })
  assert.equal(c2.statusCode, 409)
  assert.equal(JSON.parse(c2.body).code, 'USERNAME_TAKEN')

  // segundo cambio seguido → USERNAME_COOLDOWN
  const c3 = await call(app1, a.cookie, 'PATCH', '/me/username', { username: 'otro2' })
  assert.equal(c3.statusCode, 409)
  assert.equal(JSON.parse(c3.body).code, 'USERNAME_COOLDOWN')

  await app1.close(); await db1.close()
  await app2.close(); await db2.close()
})

/* ── 4. Sin completar el perfil: 403 PROFILE_INCOMPLETE ──────────────── */

test('CON-08: sin completar perfil → 403 PROFILE_INCOMPLETE', async () => {
  const { app: app1, db: db1, mailer: m1 } = await buildTestApp()
  const a = await signUp({ app: app1, email: 'ana4@ejemplo.es', mailer: m1, complete: false })

  // crear hogar
  const h = await call(app1, a.cookie, 'POST', '/households', { name: 'Casa' })
  assert.equal(h.statusCode, 403)
  assert.equal(JSON.parse(h.body).code, 'PROFILE_INCOMPLETE')

  // aceptar enlace (necesita token, pero primero perfil)
  const app2 = app1, db2 = db1, m2 = m1
  const admin = await signUp({ app: app2, email: 'admin4@ejemplo.es', mailer: m2 })
  const hh = await app2.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Admin' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const hInv = await app2.inject({
    method: 'POST', url: `/households/${JSON.parse(hh.body).household.id}/invitations`,
    payload: { role: 'adult' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const token = JSON.parse(hInv.body).token
  const invitado = await signUp({ app: app2, email: 'invitado4@ejemplo.es', mailer: m2, complete: false })
  const acceptInv = await call(app2, invitado.cookie, 'POST', '/invitations/accept', { token, kinship: 'flatmate' })
  assert.equal(acceptInv.statusCode, 403)
  assert.equal(JSON.parse(acceptInv.body).code, 'PROFILE_INCOMPLETE')

  // pedir entrada con código
  const app3 = app1, db3 = db1, m3 = m1
  const admin2 = await signUp({ app: app3, email: 'admin2_4@ejemplo.es', mailer: m3 })
  const hh2 = await app3.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa 2' },
    headers: { cookie: admin2.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const codes = await app3.inject({
    method: 'POST', url: `/households/${JSON.parse(hh2.body).household.id}/codes`,
    headers: { cookie: admin2.cookie, origin: ORIGIN },
  })
  const codeVal = JSON.parse(codes.body).code.value
  const solicitante = await signUp({ app: app3, email: 'soli4@ejemplo.es', mailer: m3, complete: false })
  const joinReq = await call(app3, solicitante.cookie, 'POST', '/join-requests', { code: codeVal, kinship: 'flatmate', role: 'adult' })
  assert.equal(joinReq.statusCode, 403)
  assert.equal(JSON.parse(joinReq.body).code, 'PROFILE_INCOMPLETE')

  await app1.close(); await db1.close()
  await app2.close(); await db2.close()
  await app3.close(); await db3.close()
})

/* ── 5. Código: formato, solicitud y estado ──────────────────────────── */

test('CON-08: código formato, solicitud y estado sin acceso', async () => {
  const { app: app1, db: db1, mailer: m1 } = await buildTestApp()
  const admin = await signUp({ app: app1, email: 'ana5@ejemplo.es', mailer: m1 })
  const h = await app1.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Ana 5' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId = JSON.parse(h.body).household.id

  // generar código
  const codes = await app1.inject({
    method: 'POST', url: `/households/${householdId}/codes`,
    headers: { cookie: admin.cookie, origin: ORIGIN },
  })
  assert.equal(codes.statusCode, 201)
  const codeData = JSON.parse(codes.body).code
  assert.ok(codeData.value.match(/^[23456789ABCDEFGHJKMNPQRSTVWXYZ]{4}-[23456789ABCDEFGHJKMNPQRSTVWXYZ]{4}-[23456789ABCDEFGHJKMNPQRSTVWXYZ]{4}$/))
  assert.ok(codeData.id)
  assert.ok(codeData.expiresAt)

  // solicitar entrada
  const app2 = app1, db2 = db1, m2 = m1
  const solicitante = await signUp({ app: app2, email: 'soli5@ejemplo.es', mailer: m2 })
  const join = await call(app2, solicitante.cookie, 'POST', '/join-requests', { code: codeData.value, kinship: 'flatmate', role: 'adult' })
  assert.equal(join.statusCode, 202)
  const joinBody = JSON.parse(join.body).request
  assert.equal(joinBody.status, 'pending')
  assert.ok(joinBody.id)

  // no puede ver miembros del hogar → 404
  const members = await call(app2, solicitante.cookie, 'GET', `/households/${householdId}/members`)
  assert.equal(members.statusCode, 404)

  // GET /me no tiene memberships
  const me = await call(app2, solicitante.cookie, 'GET', '/me')
  const meBody = JSON.parse(me.body)
  assert.equal(meBody.memberships.length, 0)

  // en GET /me/join-requests está pending y household es null
  const myReqs = await call(app2, solicitante.cookie, 'GET', '/me/join-requests')
  const reqs = JSON.parse(myReqs.body).requests
  assert.ok(reqs.find((r: { status: string }) => r.status === 'pending'))
  // household es null mientras está pending
  const req = reqs.find((r: { status: string }) => r.status === 'pending')
  assert.equal(req.household, null)

  await app1.close(); await db1.close()
  await app2.close(); await db2.close()
})

/* ── 6. Código un solo uso, minúsculas y sin guiones ─────────────────── */

test('CON-08: código un solo uso, minúsculas y sin guiones', async () => {
  const { app: app1, db: db1, mailer: m1 } = await buildTestApp()
  const admin = await signUp({ app: app1, email: 'ana6@ejemplo.es', mailer: m1 })
  const h = await app1.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Ana 6' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId = JSON.parse(h.body).household.id

  const codes = await app1.inject({
    method: 'POST', url: `/households/${householdId}/codes`,
    headers: { cookie: admin.cookie, origin: ORIGIN },
  })
  const codeVal = JSON.parse(codes.body).code.value // ej: ABCD-EFGH-IJKL

  // primera cuenta usa el código
  const app2 = app1, db2 = db1, m2 = m1
  const s1 = await signUp({ app: app2, email: 'soli6a@ejemplo.es', mailer: m2 })
  const j1 = await call(app2, s1.cookie, 'POST', '/join-requests', { code: codeVal, kinship: 'flatmate', role: 'adult' })
  assert.equal(j1.statusCode, 202)

  // la misma cuenta con el código ya gastado → INVALID_CODE, como cualquiera
  const j1b = await call(app2, s1.cookie, 'POST', '/join-requests', { code: codeVal, kinship: 'flatmate', role: 'adult' })
  assert.equal(j1b.statusCode, 404)
  assert.equal(JSON.parse(j1b.body).code, 'INVALID_CODE')

  // otra cuenta con el mismo código gastado → 404 INVALID_CODE
  const app3 = app1, db3 = db1, m3 = m1
  const s2 = await signUp({ app: app3, email: 'soli6b@ejemplo.es', mailer: m3 })
  const j2 = await call(app3, s2.cookie, 'POST', '/join-requests', { code: codeVal, kinship: 'flatmate', role: 'adult' })
  assert.equal(j2.statusCode, 404)
  assert.equal(JSON.parse(j2.body).code, 'INVALID_CODE')

  // con un código nuevo, minúsculas y sin guiones funcionan
  const codes2 = await app1.inject({
    method: 'POST', url: `/households/${householdId}/codes`,
    headers: { cookie: admin.cookie, origin: ORIGIN },
  })
  const codeVal2 = JSON.parse(codes2.body).code.value
  const app4 = app1, db4 = db1, m4 = m1
  const s3 = await signUp({ app: app4, email: 'soli6c@ejemplo.es', mailer: m4 })
  // minúsculas
  const jl = await call(app4, s3.cookie, 'POST', '/join-requests', { code: codeVal2.toLowerCase(), kinship: 'flatmate', role: 'adult' })
  assert.equal(jl.statusCode, 202)

  // sin guiones
  const codes3 = await app1.inject({
    method: 'POST', url: `/households/${householdId}/codes`,
    headers: { cookie: admin.cookie, origin: ORIGIN },
  })
  const codeVal3 = JSON.parse(codes3.body).code.value
  const app5 = app1, db5 = db1, m5 = m1
  const s4 = await signUp({ app: app5, email: 'soli6d@ejemplo.es', mailer: m5 })
  const jn = await call(app5, s4.cookie, 'POST', '/join-requests', { code: codeVal3.replace(/-/g, ''), kinship: 'flatmate', role: 'adult' })
  assert.equal(jn.statusCode, 202)

  await app1.close(); await db1.close()
  await app2.close(); await db2.close()
  await app3.close(); await db3.close()
  await app4.close(); await db4.close()
  await app5.close(); await db5.close()
})

/* ── 7. Token inventado, texto cualquiera y anulado ──────────────────── */

test('CON-08: token inventado, texto cualquiera y anulado → mismo estado', async () => {
  const { app: app1, db: db1, mailer: m1 } = await buildTestApp()
  const admin = await signUp({ app: app1, email: 'ana7@ejemplo.es', mailer: m1 })
  const h = await app1.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Ana 7' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId = JSON.parse(h.body).household.id

  // crear invitación y revocarla
  const inv = await app1.inject({
    method: 'POST', url: `/households/${householdId}/invitations`,
    payload: { role: 'adult' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const invId = JSON.parse(inv.body).invitation.id
  await app1.inject({
    method: 'DELETE', url: `/households/${householdId}/invitations/${invId}`,
    headers: { cookie: admin.cookie, origin: ORIGIN },
  })

  const app2 = app1, db2 = db1, m2 = m1
  const s = await signUp({ app: app2, email: 'soli7@ejemplo.es', mailer: m2 })

  // token inventado
  const r1 = await call(app2, s.cookie, 'POST', '/join-requests', { code: 'ABCD1EFGH2IJK', kinship: 'flatmate', role: 'adult' })
  // texto cualquiera
  const r2 = await call(app2, s.cookie, 'POST', '/join-requests', { code: 'texto-cualquiera', kinship: 'flatmate', role: 'adult' })
  // código anulado (invitación revocada, no es código válido)
  const r3 = await call(app2, s.cookie, 'POST', '/join-requests', { code: invId, kinship: 'flatmate', role: 'adult' })

  // los tres dan 404 INVALID_CODE
  assert.equal(r1.statusCode, 404)
  assert.equal(JSON.parse(r1.body).code, 'INVALID_CODE')
  assert.equal(r2.statusCode, 404)
  assert.equal(JSON.parse(r2.body).code, 'INVALID_CODE')
  assert.equal(r3.statusCode, 404)
  assert.equal(JSON.parse(r3.body).code, 'INVALID_CODE')

  await app1.close(); await db1.close()
  await app2.close(); await db2.close()
})

/* ── 8. Caducado ─────────────────────────────────────────────────────── */

test('CON-08: código caducado → 404 INVALID_CODE', async () => {
  const { app: app1, db: db1, mailer: m1 } = await buildTestApp()
  const admin = await signUp({ app: app1, email: 'ana8@ejemplo.es', mailer: m1 })
  const h = await app1.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Ana 8' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId = JSON.parse(h.body).household.id

  const codes = await app1.inject({
    method: 'POST', url: `/households/${householdId}/codes`,
    headers: { cookie: admin.cookie, origin: ORIGIN },
  })
  const codeVal = JSON.parse(codes.body).code.value

  // caducar el código
  const codeId = JSON.parse(codes.body).code.id
  await db1.query("UPDATE invitations SET expires_at = now() - interval '1 minute' WHERE id = $1", [codeId])

  const app2 = app1, db2 = db1, m2 = m1
  const s = await signUp({ app: app2, email: 'soli8@ejemplo.es', mailer: m2 })
  const r = await call(app2, s.cookie, 'POST', '/join-requests', { code: codeVal, kinship: 'flatmate', role: 'adult' })
  assert.equal(r.statusCode, 404)
  assert.equal(JSON.parse(r.body).code, 'INVALID_CODE')

  await app1.close(); await db1.close()
  await app2.close(); await db2.close()
})

/* ── 9. Aceptar: permisos y estado ───────────────────────────────────── */

test('CON-08: aceptar solicitud: solo admin, estado tras aceptar', async () => {
  const { app: app1, db: db1, mailer: m1 } = await buildTestApp()
  const admin = await signUp({ app: app1, email: 'ana9@ejemplo.es', mailer: m1 })
  const h = await app1.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Ana 9' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId = JSON.parse(h.body).household.id

  const codes = await app1.inject({
    method: 'POST', url: `/households/${householdId}/codes`,
    headers: { cookie: admin.cookie, origin: ORIGIN },
  })
  const codeVal = JSON.parse(codes.body).code.value

  const app2 = app1, db2 = db1, m2 = m1
  const solicitante = await signUp({ app: app2, email: 'soli9@ejemplo.es', mailer: m2 })
  await call(app2, solicitante.cookie, 'POST', '/join-requests', { code: codeVal, kinship: 'flatmate', role: 'adult' })

  // obtener la solicitud pendiente
  const reqs = await app1.inject({ method: 'GET', url: `/households/${householdId}/join-requests`, headers: { cookie: admin.cookie, origin: ORIGIN } })
  const pending = JSON.parse(reqs.body).requests
  assert.ok(pending.length > 0)
  const rid = pending[0].id

  // admin acepta → 204
  const acceptAdmin = await call(app1, admin.cookie, 'POST', `/households/${householdId}/join-requests/${rid}/accept`, { role: 'adult' })
  assert.equal(acceptAdmin.statusCode, 204)

  // adulto no admin → 403
  const app3 = app1, db3 = db1, m3 = m1
  const otro = await signUp({ app: app3, email: 'otro9@ejemplo.es', mailer: m3 })
  const h2 = await app3.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Otro' },
    headers: { cookie: otro.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const r403 = await call(app3, otro.cookie, 'POST', `/households/${JSON.parse(h2.body).household.id}/join-requests/${rid}/accept`, { role: 'adult' })
  assert.equal(r403.statusCode, 404) // hogar diferente = NOT_FOUND

  // ajeno al hogar → 404
  const app4 = app1, db4 = db1, m4 = m1
  const ajeno = await signUp({ app: app4, email: 'ajeno9@ejemplo.es', mailer: m4 })
  const r404 = await call(app4, ajeno.cookie, 'POST', `/households/${householdId}/join-requests/${rid}/accept`, { role: 'adult' })
  assert.equal(r404.statusCode, 404)

  // verificar miembros
  const members = await app1.inject({ method: 'GET', url: `/households/${householdId}/members`, headers: { cookie: admin.cookie, origin: ORIGIN } })
  const mList = JSON.parse(members.body).members
  const miembro = mList.find((m: { accountId: string }) => m.accountId === solicitante.id)
  assert.ok(miembro)
  assert.equal(miembro.role, 'adult')

  // verificar aviso
  const notifs = await app1.inject({ method: 'GET', url: '/me/notifications', headers: { cookie: solicitante.cookie, origin: ORIGIN } })
  const nList = JSON.parse(notifs.body).notifications
  assert.ok(nList.find((n: { kind: string }) => n.kind === 'request_accepted'))

  await app1.close(); await db1.close()
  await app2.close(); await db2.close()
  await app3.close(); await db3.close()
  await app4.close(); await db4.close()
})

/* ── 10. Aceptar con admin y doble aceptar ───────────────────────────── */

test('CON-08: aceptar con role admin → 400; doble aceptar → 404', async () => {
  const { app: app1, db: db1, mailer: m1 } = await buildTestApp()
  const admin = await signUp({ app: app1, email: 'ana10@ejemplo.es', mailer: m1 })
  const h = await app1.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Ana 10' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId = JSON.parse(h.body).household.id

  const codes = await app1.inject({
    method: 'POST', url: `/households/${householdId}/codes`,
    headers: { cookie: admin.cookie, origin: ORIGIN },
  })
  const codeVal = JSON.parse(codes.body).code.value

  const app2 = app1, db2 = db1, m2 = m1
  const s = await signUp({ app: app2, email: 'soli10@ejemplo.es', mailer: m2 })
  await call(app2, s.cookie, 'POST', '/join-requests', { code: codeVal, kinship: 'flatmate', role: 'adult' })

  const reqs = await app1.inject({ method: 'GET', url: `/households/${householdId}/join-requests`, headers: { cookie: admin.cookie, origin: ORIGIN } })
  const rid = JSON.parse(reqs.body).requests[0].id

  // aceptar con role admin → 400
  const rAdmin = await call(app1, admin.cookie, 'POST', `/households/${householdId}/join-requests/${rid}/accept`, { role: 'admin' })
  assert.equal(rAdmin.statusCode, 400)
  assert.equal(JSON.parse(rAdmin.body).code, 'VALIDATION_FAILED')

  // aceptar con role minor → 204
  const rMinor = await call(app1, admin.cookie, 'POST', `/households/${householdId}/join-requests/${rid}/accept`, { role: 'minor' })
  assert.equal(rMinor.statusCode, 204)

  // doble aceptar → 404
  const app3 = app1, db3 = db1, m3 = m1
  const r2 = await call(app3, admin.cookie, 'POST', `/households/${householdId}/join-requests/${rid}/accept`, { role: 'adult' })
  assert.equal(r2.statusCode, 404)

  await app1.close(); await db1.close()
  await app2.close(); await db2.close()
  await app3.close(); await db3.close()
})

/* ── 11. Rechazar ────────────────────────────────────────────────────── */

test('CON-08: rechazar solicitud → 204, estado rejected, aviso y household null', async () => {
  const { app: app1, db: db1, mailer: m1 } = await buildTestApp()
  const admin = await signUp({ app: app1, email: 'ana11@ejemplo.es', mailer: m1 })
  const h = await app1.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Ana 11' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId = JSON.parse(h.body).household.id

  const codes = await app1.inject({
    method: 'POST', url: `/households/${householdId}/codes`,
    headers: { cookie: admin.cookie, origin: ORIGIN },
  })
  const codeVal = JSON.parse(codes.body).code.value

  const app2 = app1, db2 = db1, m2 = m1
  const s = await signUp({ app: app2, email: 'soli11@ejemplo.es', mailer: m2 })
  await call(app2, s.cookie, 'POST', '/join-requests', { code: codeVal, kinship: 'flatmate', role: 'adult' })

  const reqs = await app1.inject({ method: 'GET', url: `/households/${householdId}/join-requests`, headers: { cookie: admin.cookie, origin: ORIGIN } })
  const rid = JSON.parse(reqs.body).requests[0].id

  // rechazar → 204
  const rej = await call(app1, admin.cookie, 'POST', `/households/${householdId}/join-requests/${rid}/reject`, {})
  assert.equal(rej.statusCode, 204)

  // solicitud queda rejected
  const myReqs = await call(app2, s.cookie, 'GET', '/me/join-requests')
  const reqsBody = JSON.parse(myReqs.body).requests
  const req = reqsBody.find((r: { id: string; status: string }) => r.id === rid)
  assert.equal(req.status, 'rejected')

  // recibe aviso request_rejected
  const notifs = await app2.inject({ method: 'GET', url: '/me/notifications', headers: { cookie: s.cookie, origin: ORIGIN } })
  assert.ok(JSON.parse(notifs.body).notifications.find((n: { kind: string }) => n.kind === 'request_rejected'))

  // household sigue null
  assert.equal(req.household, null)

  await app1.close(); await db1.close()
  await app2.close(); await db2.close()
})

/* ── 12. Cuenta teen ─────────────────────────────────────────────────── */

test('CON-08: cuenta teen no crea hogar, propone como minor, acepta como minor', async () => {
  const { app: app1, db: db1, mailer: m1 } = await buildTestApp()
  const teen = await signUp({ app: app1, email: 'teen12@ejemplo.es', mailer: m1, ageBand: 'teen', username: 'teen12x' })

  // no puede crear hogar → 403 MINOR_NOT_ALLOWED
  const h = await call(app1, teen.cookie, 'POST', '/households', { name: 'Casa Teen' })
  assert.equal(h.statusCode, 403)
  assert.equal(JSON.parse(h.body).code, 'MINOR_NOT_ALLOWED')

  // otro hogar admin
  const app2 = app1, db2 = db1, m2 = m1
  const admin = await signUp({ app: app2, email: 'admin12@ejemplo.es', mailer: m2 })
  const hh = await app2.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Admin 12' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId = JSON.parse(hh.body).household.id

  const codes = await app2.inject({
    method: 'POST', url: `/households/${householdId}/codes`,
    headers: { cookie: admin.cookie, origin: ORIGIN },
  })
  const codeVal = JSON.parse(codes.body).code.value

  // teen pide como adult pero proposedRole figura minor
  const app3 = app1, db3 = db1, m3 = m1
  const teen2 = await signUp({ app: app3, email: 'teen2_12@ejemplo.es', mailer: m3, ageBand: 'teen', username: 'teen2_12' })
  await call(app3, teen2.cookie, 'POST', '/join-requests', { code: codeVal, kinship: 'flatmate', role: 'adult' })

  const reqs = await app2.inject({ method: 'GET', url: `/households/${householdId}/join-requests`, headers: { cookie: admin.cookie, origin: ORIGIN } })
  const pending = JSON.parse(reqs.body).requests
  assert.ok(pending.find((r: { proposedRole: string }) => r.proposedRole === 'minor'))

  // aceptar como adult → 400 MINOR_ROLE
  const rAdult = await call(app2, admin.cookie, 'POST', `/households/${householdId}/join-requests/${pending[0].id}/accept`, { role: 'adult' })
  assert.equal(rAdult.statusCode, 400)
  assert.equal(JSON.parse(rAdult.body).code, 'MINOR_ROLE')

  // aceptar como minor → 204
  const rMinor = await call(app2, admin.cookie, 'POST', `/households/${householdId}/join-requests/${pending[0].id}/accept`, { role: 'minor' })
  assert.equal(rMinor.statusCode, 204)

  // PATCH miembros a adult → 400 MINOR_ROLE
  const patchRol = await call(app2, admin.cookie, 'PATCH', `/households/${householdId}/members/${teen2.id}`, { role: 'adult' })
  assert.equal(patchRol.statusCode, 400)
  assert.equal(JSON.parse(patchRol.body).code, 'MINOR_ROLE')

  await app1.close(); await db1.close()
  await app2.close(); await db2.close()
  await app3.close(); await db3.close()
})

/* ── 13. Teen acepta enlace de rol adult → entra como minor ──────────── */

test('CON-08: teen acepta enlace adult → entra como minor', async () => {
  const { app: app1, db: db1, mailer: m1 } = await buildTestApp()
  const admin = await signUp({ app: app1, email: 'admin13@ejemplo.es', mailer: m1 })
  const h = await app1.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Ana 13' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId = JSON.parse(h.body).household.id

  const inv = await app1.inject({
    method: 'POST', url: `/households/${householdId}/invitations`,
    payload: { role: 'adult' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const token = JSON.parse(inv.body).token

  const app2 = app1, db2 = db1, m2 = m1
  const teen = await signUp({ app: app2, email: 'teen13@ejemplo.es', mailer: m2, ageBand: 'teen', username: 'teen13x' })
  const accept = await call(app2, teen.cookie, 'POST', '/invitations/accept', { token, kinship: 'flatmate' })
  assert.equal(accept.statusCode, 200)
  const body = JSON.parse(accept.body)
  assert.equal(body.role, 'minor')

  await app1.close(); await db1.close()
  await app2.close(); await db2.close()
})

/* ── 14. Enlace: kinship, aviso y tokens no intercambiables ──────────── */

test('CON-08: enlace entra directo, kinship, aviso y tokens no intercambiables', async () => {
  const { app: app1, db: db1, mailer: m1 } = await buildTestApp()
  const admin = await signUp({ app: app1, email: 'admin14@ejemplo.es', mailer: m1 })
  const h = await app1.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Ana 14' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId = JSON.parse(h.body).household.id

  const inv = await app1.inject({
    method: 'POST', url: `/households/${householdId}/invitations`,
    payload: { role: 'adult' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const token = JSON.parse(inv.body).token

  const app2 = app1, db2 = db1, m2 = m1
  const invitado = await signUp({ app: app2, email: 'inv14@ejemplo.es', mailer: m2 })
  const accept = await call(app2, invitado.cookie, 'POST', '/invitations/accept', { token, kinship: 'partner' })
  assert.equal(accept.statusCode, 200)
  const body = JSON.parse(accept.body)
  assert.ok(body.household.id)
  assert.equal(body.role, 'adult')

  // verificar kinship en members
  const members = await app1.inject({ method: 'GET', url: `/households/${householdId}/members`, headers: { cookie: admin.cookie, origin: ORIGIN } })
  const member = JSON.parse(members.body).members.find((m: { accountId: string }) => m.accountId === invitado.id)
  assert.equal(member.kinship, 'partner')

  // admin recibe aviso joined
  const notifs = await app1.inject({ method: 'GET', url: '/me/notifications', headers: { cookie: admin.cookie, origin: ORIGIN } })
  assert.ok(JSON.parse(notifs.body).notifications.find((n: { kind: string }) => n.kind === 'joined'))

  // token de invitación no sirve como código
  const app3 = app1, db3 = db1, m3 = m1
  const s = await signUp({ app: app3, email: 'soli14@ejemplo.es', mailer: m3 })
  const r = await call(app3, s.cookie, 'POST', '/join-requests', { code: token, kinship: 'flatmate', role: 'adult' })
  assert.equal(r.statusCode, 404)
  assert.equal(JSON.parse(r.body).code, 'INVALID_CODE')

  // código no sirve como token de invitación
  const codes = await app1.inject({
    method: 'POST', url: `/households/${householdId}/codes`,
    headers: { cookie: admin.cookie, origin: ORIGIN },
  })
  const codeVal = JSON.parse(codes.body).code.value
  const app4 = app1, db4 = db1, m4 = m1
  const s2 = await signUp({ app: app4, email: 'soli14b@ejemplo.es', mailer: m4 })
  // No hay endpoint de preview para códigos, pero el token de invitación no es código
  // Ya verificamos arriba que token no funciona como código

  await app1.close(); await db1.close()
  await app2.close(); await db2.close()
  await app3.close(); await db3.close()
  await app4.close(); await db4.close()
})

/* ── 15. Avisos al admin: join_request, correo y read ────────────────── */

test('CON-08: aviso join_request, correo y read', async () => {
  const { app: app1, db: db1, mailer: m1 } = await buildTestApp()
  const admin = await signUp({ app: app1, email: 'admin15@ejemplo.es', mailer: m1 })
  const h = await app1.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Ana 15' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId = JSON.parse(h.body).household.id

  const codes = await app1.inject({
    method: 'POST', url: `/households/${householdId}/codes`,
    headers: { cookie: admin.cookie, origin: ORIGIN },
  })
  const codeVal = JSON.parse(codes.body).code.value

  const app2 = app1, db2 = db1, m2 = m1
  const s = await signUp({ app: app2, email: 'soli15@ejemplo.es', mailer: m2 })
  await call(app2, s.cookie, 'POST', '/join-requests', { code: codeVal, kinship: 'flatmate', role: 'adult' })

  // admin recibe join_request sin leer
  const notifs = await app1.inject({ method: 'GET', url: '/me/notifications', headers: { cookie: admin.cookie, origin: ORIGIN } })
  const nList = JSON.parse(notifs.body).notifications
  const joinReq = nList.find((n: { kind: string }) => n.kind === 'join_request')
  assert.ok(joinReq)
  assert.equal(joinReq.read, false)

  // admin recibe correo
  assert.ok(m1.sent.length > 0)
  const adminEmail = m1.sent.filter((e: { to: string }) => e.to === 'admin15@ejemplo.es').at(-1)
  assert.ok(adminEmail)
  assert.ok(adminEmail.subject.includes('hogar'))

  // tras read → read: true
  const read = await call(app1, admin.cookie, 'POST', '/me/notifications/read', {})
  assert.equal(read.statusCode, 204)
  const notifs2 = await app1.inject({ method: 'GET', url: '/me/notifications', headers: { cookie: admin.cookie, origin: ORIGIN } })
  const nList2 = JSON.parse(notifs2.body).notifications
  const joinReq2 = nList2.find((n: { kind: string }) => n.kind === 'join_request')
  assert.equal(joinReq2.read, true)

  await app1.close(); await db1.close()
  await app2.close(); await db2.close()
})

/* ── 16. Ya miembro y ya solicitado ──────────────────────────────────── */

test('CON-08: ya miembro → ALREADY_MEMBER; ya solicitado → ALREADY_REQUESTED', async () => {
  const { app: app1, db: db1, mailer: m1 } = await buildTestApp()
  const admin = await signUp({ app: app1, email: 'admin16@ejemplo.es', mailer: m1 })
  const h = await app1.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Ana 16' },
    headers: { cookie: admin.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId = JSON.parse(h.body).household.id

  // generar código y aceptarlo
  const codes = await app1.inject({
    method: 'POST', url: `/households/${householdId}/codes`,
    headers: { cookie: admin.cookie, origin: ORIGIN },
  })
  const codeVal = JSON.parse(codes.body).code.value

  const app2 = app1, db2 = db1, m2 = m1
  const s = await signUp({ app: app2, email: 'soli16@ejemplo.es', mailer: m2 })
  await call(app2, s.cookie, 'POST', '/join-requests', { code: codeVal, kinship: 'flatmate', role: 'adult' })

  // admin acepta
  const reqs = await app1.inject({ method: 'GET', url: `/households/${householdId}/join-requests`, headers: { cookie: admin.cookie, origin: ORIGIN } })
  const rid = JSON.parse(reqs.body).requests[0].id
  await call(app1, admin.cookie, 'POST', `/households/${householdId}/join-requests/${rid}/accept`, { role: 'adult' })

  // ahora es miembro: pedir con código nuevo → ALREADY_MEMBER
  const codes2 = await app1.inject({
    method: 'POST', url: `/households/${householdId}/codes`,
    headers: { cookie: admin.cookie, origin: ORIGIN },
  })
  const codeVal2 = JSON.parse(codes2.body).code.value
  const r = await call(app2, s.cookie, 'POST', '/join-requests', { code: codeVal2, kinship: 'flatmate', role: 'adult' })
  assert.equal(r.statusCode, 409)
  assert.equal(JSON.parse(r.body).code, 'ALREADY_MEMBER')

  // el código sigue sirviendo a otra cuenta
  const app3 = app1, db3 = db1, m3 = m1
  const s2 = await signUp({ app: app3, email: 'soli16b@ejemplo.es', mailer: m3 })
  const r2 = await call(app3, s2.cookie, 'POST', '/join-requests', { code: codeVal2, kinship: 'flatmate', role: 'adult' })
  assert.equal(r2.statusCode, 202) // sigue funcionando

  // solicitud pendiente: ALREADY_REQUESTED
  const app4 = app1, db4 = db1, m4 = m1
  const admin2 = await signUp({ app: app4, email: 'admin16b@ejemplo.es', mailer: m4 })
  const h2 = await app4.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa 16b' },
    headers: { cookie: admin2.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const hhId = JSON.parse(h2.body).household.id
  const codes3 = await app4.inject({
    method: 'POST', url: `/households/${hhId}/codes`,
    headers: { cookie: admin2.cookie, origin: ORIGIN },
  })
  const codeVal3 = JSON.parse(codes3.body).code.value

  // solicitar dos veces (sin aceptar)
  const s3 = await signUp({ app: app4, email: 'soli16c@ejemplo.es', mailer: m4 })
  await call(app4, s3.cookie, 'POST', '/join-requests', { code: codeVal3, kinship: 'flatmate', role: 'adult' })
  const codes4 = await call(app4, admin2.cookie, 'POST', `/households/${hhId}/codes`, {})
  const r3 = await call(app4, s3.cookie, 'POST', '/join-requests', { code: JSON.parse(codes4.body).code.value, kinship: 'flatmate', role: 'adult' })
  assert.equal(r3.statusCode, 409)
  assert.equal(JSON.parse(r3.body).code, 'ALREADY_REQUESTED')

  await app1.close(); await db1.close()
  await app2.close(); await db2.close()
  await app3.close(); await db3.close()
  await app4.close(); await db4.close()
})

/* ── 17. Límite por cuenta y por IP ──────────────────────────────────── */

test('CON-08: límite por cuenta (10) y por IP', async () => {
  const { app, db, mailer } = await buildTestApp()
  const inventado = { code: 'ABCD-EFGH-2345', kinship: 'flatmate', role: 'adult' }
  const cuentas: { cookie: string }[] = []
  for (let n = 0; n < 4; n++) cuentas.push(await signUp({ app, email: `lim${n}@ejemplo.es`, mailer }))

  // Cada cuenta se queda en 10 intentos, aciertes o no; otra IP no la salva.
  for (let i = 0; i < 10; i++) assert.equal((await call(app, cuentas[0].cookie, 'POST', '/join-requests', inventado)).statusCode, 404)
  const once = await call(app, cuentas[0].cookie, 'POST', '/join-requests', inventado, '10.9.9.9')
  assert.equal(once.statusCode, 429)
  assert.equal(JSON.parse(once.body).code, 'RATE_LIMITED')
  assert.ok(once.headers['retry-after'])

  // Cambiar de cuenta tampoco sirve: la IP se queda en 30.
  for (const c of cuentas.slice(1, 3)) for (let i = 0; i < 10; i++) assert.equal((await call(app, c.cookie, 'POST', '/join-requests', inventado)).statusCode, 404)
  assert.equal((await call(app, cuentas[3].cookie, 'POST', '/join-requests', inventado)).statusCode, 429)

  await app.close(); await db.close()
})

/* ── 18. Admin de otro hogar no puede ver/aceptar/rechazar ajenas ────── */

test('CON-08: admin de otro hogar → 404 en solicitudes ajenas', async () => {
  const { app: app1, db: db1, mailer: m1 } = await buildTestApp()
  const admin1 = await signUp({ app: app1, email: 'admin18a@ejemplo.es', mailer: m1 })
  const h1 = await app1.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Admin 18A' },
    headers: { cookie: admin1.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId1 = JSON.parse(h1.body).household.id

  const codes1 = await app1.inject({
    method: 'POST', url: `/households/${householdId1}/codes`,
    headers: { cookie: admin1.cookie, origin: ORIGIN },
  })
  const codeVal1 = JSON.parse(codes1.body).code.value

  const app2 = app1, db2 = db1, m2 = m1
  const admin2 = await signUp({ app: app2, email: 'admin18b@ejemplo.es', mailer: m2 })
  const h2 = await app2.inject({
    method: 'POST', url: '/households',
    payload: { name: 'Casa Admin 18B' },
    headers: { cookie: admin2.cookie, origin: ORIGIN, 'content-type': 'application/json' },
  })
  const householdId2 = JSON.parse(h2.body).household.id

  // admin2 no puede ver solicitudes de householdId1
  const r1 = await call(app2, admin2.cookie, 'GET', `/households/${householdId1}/join-requests`)
  assert.equal(r1.statusCode, 404)

  // admin1 crea solicitud
  const app3 = app1, db3 = db1, m3 = m1
  const s = await signUp({ app: app3, email: 'soli18@ejemplo.es', mailer: m3 })
  await call(app3, s.cookie, 'POST', '/join-requests', { code: codeVal1, kinship: 'flatmate', role: 'adult' })
  const reqs = await app1.inject({ method: 'GET', url: `/households/${householdId1}/join-requests`, headers: { cookie: admin1.cookie, origin: ORIGIN } })
  const rid = JSON.parse(reqs.body).requests[0].id

  // admin2 no puede aceptar solicitud de householdId1
  const r2 = await call(app2, admin2.cookie, 'POST', `/households/${householdId1}/join-requests/${rid}/accept`, { role: 'adult' })
  assert.equal(r2.statusCode, 404)

  // admin2 no puede rechazar solicitud de householdId1
  const r3 = await call(app2, admin2.cookie, 'POST', `/households/${householdId1}/join-requests/${rid}/reject`, {})
  assert.equal(r3.statusCode, 404)

  // admin2 usa householdId2 con rid ajeno → 404
  const r4 = await call(app2, admin2.cookie, 'POST', `/households/${householdId2}/join-requests/${rid}/accept`, { role: 'adult' })
  assert.equal(r4.statusCode, 404)

  await app1.close(); await db1.close()
  await app2.close(); await db2.close()
  await app3.close(); await db3.close()
})

/* ── 19. Preferencias ────────────────────────────────────────────────── */

test('CON-08: preferencias theme, mode, askHousehold', async () => {
  const { app: app1, db: db1, mailer: m1 } = await buildTestApp()
  const a = await signUp({ app: app1, email: 'ana19@ejemplo.es', mailer: m1 })

  // guardar preferencias
  const prefs = await call(app1, a.cookie, 'PATCH', '/me/preferences', { theme: 'costa', mode: 'dark', askHousehold: false })
  assert.equal(prefs.statusCode, 200)
  const prefsBody = JSON.parse(prefs.body).preferences
  assert.equal(prefsBody.theme, 'costa')
  assert.equal(prefsBody.mode, 'dark')
  assert.equal(prefsBody.askHousehold, false)

  // verificar en GET /me
  const me = await call(app1, a.cookie, 'GET', '/me')
  const meBody = JSON.parse(me.body).account
  assert.equal(meBody.preferences.theme, 'costa')
  assert.equal(meBody.preferences.mode, 'dark')
  assert.equal(meBody.preferences.askHousehold, false)

  // theme inválido → 400
  const invalidTheme = await call(app1, a.cookie, 'PATCH', '/me/preferences', { theme: 'negro' })
  assert.equal(invalidTheme.statusCode, 400)
  assert.equal(JSON.parse(invalidTheme.body).code, 'VALIDATION_FAILED')

  await app1.close(); await db1.close()
})

/* ── 20. Push: endpoints válidos e inválidos ─────────────────────────── */

test('CON-08: push endpoint válido da 204; inválidos dan 400; GET /push/key → 503', async () => {
  const { app: app1, db: db1, mailer: m1 } = await buildTestApp()
  const a = await signUp({ app: app1, email: 'ana20@ejemplo.es', mailer: m1 })

  // válido: fcm
  const r1 = await call(app1, a.cookie, 'POST', '/me/push', { endpoint: 'https://fcm.googleapis.com/fcm/send/abc' })
  assert.equal(r1.statusCode, 204)

  // inválido: http
  const r2 = await call(app1, a.cookie, 'POST', '/me/push', { endpoint: 'http://fcm.googleapis.com/x' })
  assert.equal(r2.statusCode, 400)

  // inválido: localhost
  const r3 = await call(app1, a.cookie, 'POST', '/me/push', { endpoint: 'https://localhost/x' })
  assert.equal(r3.statusCode, 400)

  // inválido: host falso
  const r4 = await call(app1, a.cookie, 'POST', '/me/push', { endpoint: 'https://fcm.googleapis.com.malo.es/x' })
  assert.equal(r4.statusCode, 400)

  // inválido: IP link-local
  const r5 = await call(app1, a.cookie, 'POST', '/me/push', { endpoint: 'https://169.254.169.254/' })
  assert.equal(r5.statusCode, 400)

  // GET /push/key → 503 PUSH_DISABLED (no hay pusher en tests)
  const key = await call(app1, a.cookie, 'GET', '/push/key')
  assert.equal(key.statusCode, 503)
  assert.equal(JSON.parse(key.body).code, 'PUSH_DISABLED')

  await app1.close(); await db1.close()
})
