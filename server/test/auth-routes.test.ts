import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import Fastify from 'fastify';
import { openDb } from '../src/db.ts';
import { seed } from '../src/seed.ts';
import { buildApp } from '../src/app.ts';
import { registerAuth } from '../src/auth/routes.ts';
import { createMemoryMailer } from '../src/auth/mailer.ts';
import { createLimiter } from '../src/auth/rateLimit.ts';
import type { IdTokenVerifier } from '../src/auth/oidc.ts';

const PASSWORD = 'una frase larga y segura';
const ORIGIN = 'http://localhost:5173';

const google: IdTokenVerifier = async (t) => {
  if (t === 'bueno') return { subject: 'g-1', email: 'ana@ejemplo.es', emailVerified: true, name: 'Ana' };
  if (t === 'sin-verificar') return { subject: 'g-2', email: 'leo@ejemplo.es', emailVerified: false };
  throw new Error('INVALID_TOKEN');
};

async function setup() {
  const db = await openDb();
  const mailer = createMemoryMailer();
  const app = Fastify();
  registerAuth(
    app,
    { db, mailer, codeSecret: 'secreto-de-prueba', appUrl: 'https://casa.ejemplo.es', secureCookie: true, google },
    { perEmail: createLimiter({ max: 5, windowMs: 60_000 }), perIp: createLimiter({ max: 100, windowMs: 60_000 }), codes: createLimiter({ max: 3, windowMs: 60_000 }) },
  );
  const post = (url: string, payload: unknown, cookie?: string) =>
    app.inject({ method: 'POST', url, payload: payload as object, headers: cookie ? { cookie: `sid=${cookie}` } : {} });
  const session = (cookie?: string) => app.inject({ method: 'GET', url: '/auth/session', headers: cookie ? { cookie: `sid=${cookie}` } : {} });
  const close = async () => { await app.close(); await db.close(); };
  return { db, mailer, app, post, session, close };
}

const setCookie = (res: { headers: Record<string, unknown> }) => String(res.headers['set-cookie'] ?? '');
const sid = (res: { headers: Record<string, unknown> }) => decodeURIComponent(setCookie(res).match(/sid=([^;]*)/)?.[1] ?? '');
const lastCode = (mailer: { sent: { text: string }[] }) => mailer.sent.at(-1)?.text.match(/\d{6}/)?.[0] ?? '';
const body = (res: { body: string }) => JSON.parse(res.body);
const register = (post: (u: string, p: unknown) => ReturnType<ReturnType<typeof Fastify>['inject']>, email = 'ana@ejemplo.es') =>
  post('/auth/register', { name: 'Ana', email, password: PASSWORD });

test('registro: 201, cuenta sin verificar, cookie segura y correo de verificación', async () => {
  const t = await setup();
  const res = await register(t.post);
  assert.equal(res.statusCode, 201);
  assert.equal(body(res).account.emailVerified, false);
  const c = setCookie(res);
  assert.match(c, /HttpOnly/); assert.match(c, /SameSite=Lax/); assert.match(c, /Secure/);
  assert.equal(t.mailer.sent.length, 1);
  await t.close();
});

test('registro: valida nombre, correo y contraseña', async () => {
  const t = await setup();
  assert.deepEqual(body(await t.post('/auth/register', { name: 'Ana', email: 'ana@ejemplo.es', password: 'corta' })), { code: 'VALIDATION_FAILED', field: 'password' });
  assert.deepEqual(body(await t.post('/auth/register', { name: 'Ana', email: 'no-es-correo', password: PASSWORD })), { code: 'VALIDATION_FAILED', field: 'email' });
  assert.deepEqual(body(await t.post('/auth/register', { name: '  ', email: 'ana@ejemplo.es', password: PASSWORD })), { code: 'VALIDATION_FAILED', field: 'name' });
  await t.close();
});

test('registro repetido con otra capitalización: 409 REGISTRATION_FAILED', async () => {
  const t = await setup();
  await register(t.post);
  const res = await register(t.post, 'ANA@Ejemplo.es');
  assert.equal(res.statusCode, 409);
  assert.equal(body(res).code, 'REGISTRATION_FAILED');
  await t.close();
});

test('sesión: con cookie devuelve la cuenta; sin cookie 401', async () => {
  const t = await setup();
  const reg = await register(t.post);
  const ok = await t.session(sid(reg));
  assert.equal(ok.statusCode, 200);
  assert.equal(body(ok).account.email, 'ana@ejemplo.es');
  const no = await t.session();
  assert.equal(no.statusCode, 401);
  assert.equal(body(no).code, 'UNAUTHENTICATED');
  await t.close();
});

test('login: correcto, contraseña mala y cuenta inexistente dan el mismo error', async () => {
  const t = await setup();
  await register(t.post);
  const ok = await t.post('/auth/login', { email: 'ana@ejemplo.es', password: PASSWORD });
  assert.equal(ok.statusCode, 200);
  assert.ok(sid(ok));
  const bad = await t.post('/auth/login', { email: 'ana@ejemplo.es', password: 'otra frase distinta' });
  const ghost = await t.post('/auth/login', { email: 'nadie@ejemplo.es', password: PASSWORD });
  assert.equal(bad.statusCode, 401); assert.equal(ghost.statusCode, 401);
  assert.deepEqual(body(bad), body(ghost));
  assert.equal(body(bad).code, 'INVALID_CREDENTIALS');
  await t.close();
});

test('login: el 6.º intento fallido seguido da 429 con retry-after', async () => {
  const t = await setup();
  await register(t.post);
  for (let i = 0; i < 5; i++) assert.equal((await t.post('/auth/login', { email: 'ana@ejemplo.es', password: 'otra frase distinta' })).statusCode, 401);
  const res = await t.post('/auth/login', { email: 'ana@ejemplo.es', password: PASSWORD });
  assert.equal(res.statusCode, 429);
  assert.equal(body(res).code, 'RATE_LIMITED');
  assert.ok(Number(res.headers['retry-after']) > 0);
  await t.close();
});

test('código por correo: entra, no se reutiliza y no revela cuentas inexistentes', async () => {
  const t = await setup();
  await register(t.post);
  assert.equal((await t.post('/auth/code/request', { email: 'ana@ejemplo.es' })).statusCode, 202);
  const code = lastCode(t.mailer);
  const ok = await t.post('/auth/code/verify', { email: 'ana@ejemplo.es', code });
  assert.equal(ok.statusCode, 200);
  assert.ok(sid(ok));
  const again = await t.post('/auth/code/verify', { email: 'ana@ejemplo.es', code });
  assert.equal(again.statusCode, 401);
  assert.equal(body(again).code, 'INVALID_CODE');
  const before = t.mailer.sent.length;
  assert.equal((await t.post('/auth/code/request', { email: 'nadie@ejemplo.es' })).statusCode, 202);
  assert.equal(t.mailer.sent.length, before);
  await t.close();
});

test('código: tras 5 intentos fallidos el código bueno ya no vale', async () => {
  const t = await setup();
  await register(t.post);
  await t.post('/auth/code/request', { email: 'ana@ejemplo.es' });
  const code = lastCode(t.mailer);
  const wrong = code === '000000' ? '111111' : '000000';
  for (let i = 0; i < 5; i++) await t.post('/auth/code/verify', { email: 'ana@ejemplo.es', code: wrong });
  assert.equal((await t.post('/auth/code/verify', { email: 'ana@ejemplo.es', code })).statusCode, 401);
  await t.close();
});

test('verificar correo con el código del registro', async () => {
  const t = await setup();
  await register(t.post);
  const res = await t.post('/auth/code/verify', { email: 'ana@ejemplo.es', code: lastCode(t.mailer), purpose: 'verify' });
  assert.equal(res.statusCode, 200);
  assert.equal(body(res).account.emailVerified, true);
  await t.close();
});

test('Google: crea la cuenta, la reutiliza y rechaza tokens malos o sin verificar', async () => {
  const t = await setup();
  const first = await t.post('/auth/oauth/google', { idToken: 'bueno' });
  assert.equal(first.statusCode, 200);
  assert.equal(body(first).created, true);
  const second = await t.post('/auth/oauth/google', { idToken: 'bueno' });
  assert.equal(body(second).created, false);
  assert.equal(body(second).account.id, body(first).account.id);
  for (const idToken of ['malo', 'sin-verificar']) {
    const res = await t.post('/auth/oauth/google', { idToken });
    assert.equal(res.statusCode, 401);
    assert.equal(body(res).code, 'INVALID_TOKEN');
  }
  await t.close();
});

test('secuestro previo: Google verifica la cuenta, anula la contraseña y cierra sus sesiones', async () => {
  const t = await setup();
  const reg = await register(t.post);
  const res = await t.post('/auth/oauth/google', { idToken: 'bueno' });
  assert.equal(res.statusCode, 200);
  assert.equal(body(res).account.id, body(reg).account.id);
  assert.equal(body(res).account.emailVerified, true);
  assert.equal((await t.post('/auth/login', { email: 'ana@ejemplo.es', password: PASSWORD })).statusCode, 401);
  assert.equal((await t.session(sid(reg))).statusCode, 401);
  await t.close();
});

test('Apple sin configurar: 503 PROVIDER_DISABLED', async () => {
  const t = await setup();
  const res = await t.post('/auth/oauth/apple', { idToken: 'bueno' });
  assert.equal(res.statusCode, 503);
  assert.equal(body(res).code, 'PROVIDER_DISABLED');
  await t.close();
});

test('restablecer contraseña: enlace de un solo uso que revoca las sesiones anteriores', async () => {
  const t = await setup();
  const reg = await register(t.post);
  assert.equal((await t.post('/auth/password/forgot', { email: 'ana@ejemplo.es' })).statusCode, 202);
  const text = t.mailer.sent.at(-1)!.text;
  assert.match(text, /https:\/\/casa\.ejemplo\.es\/#restablecer=/);
  const token = decodeURIComponent(text.match(/restablecer=(\S+)/)![1]);
  const NEW = 'otra frase nueva y larga';
  const ok = await t.post('/auth/password/reset', { token, password: NEW });
  assert.equal(ok.statusCode, 200);
  assert.equal((await t.post('/auth/login', { email: 'ana@ejemplo.es', password: PASSWORD })).statusCode, 401);
  assert.equal((await t.post('/auth/login', { email: 'ana@ejemplo.es', password: NEW })).statusCode, 200);
  const reuse = await t.post('/auth/password/reset', { token, password: 'y otra frase más larga' });
  assert.equal(reuse.statusCode, 401);
  assert.equal(body(reuse).code, 'INVALID_TOKEN');
  assert.equal((await t.session(sid(reg))).statusCode, 401);
  await t.close();
});

test('salir: 204, borra la cookie y la sesión deja de valer', async () => {
  const t = await setup();
  const reg = await register(t.post);
  const res = await t.post('/auth/logout', {}, sid(reg));
  assert.equal(res.statusCode, 204);
  assert.match(setCookie(res), /Max-Age=0/);
  assert.equal((await t.session(sid(reg))).statusCode, 401);
  await t.close();
});

test('la base no guarda tokens ni códigos en claro', async () => {
  const t = await setup();
  await register(t.post);
  const login = await t.post('/auth/login', { email: 'ana@ejemplo.es', password: PASSWORD });
  const token = sid(login);
  const sessions = (await t.db.query('SELECT token_hash FROM sessions')) as { token_hash: string }[];
  assert.ok(sessions.length > 0);
  assert.ok(sessions.every((r) => r.token_hash !== token && !r.token_hash.includes(token)));
  const code = lastCode(t.mailer);
  const codes = (await t.db.query('SELECT code_hash FROM login_codes')) as { code_hash: string }[];
  assert.ok(codes.length > 0);
  assert.ok(codes.every((r) => !r.code_hash.includes(code)));
  await t.close();
});

test('app completa: la cookie identifica en /me y un Origin desconocido no puede cambiar datos', async () => {
  const db = await openDb();
  await seed(db);
  const mailer = createMemoryMailer();
  const app = buildApp({ db, allowTestIdentity: false, corsOrigins: [ORIGIN], auth: { mailer, codeSecret: 'secreto-de-prueba', appUrl: ORIGIN, secureCookie: false } });
  const reg = await app.inject({ method: 'POST', url: '/auth/register', headers: { origin: ORIGIN }, payload: { name: 'Pruebas', email: 'prueba@ejemplo.es', password: PASSWORD } });
  assert.equal(reg.statusCode, 201);
  const cookie = `sid=${sid(reg)}`;
  assert.equal((await app.inject({ method: 'GET', url: '/me', headers: { cookie } })).statusCode, 200);
  assert.equal((await app.inject({ method: 'GET', url: '/me' })).statusCode, 401);
  const testHeader = await app.inject({ method: 'GET', url: '/me', headers: { 'x-test-account': 'a1a1a1a1-0000-0000-0000-000000000001' } });
  assert.equal(testHeader.statusCode, 401, 'sin ALLOW_TEST_IDENTITY la cabecera de prueba no identifica');
  const csrf = await app.inject({ method: 'POST', url: '/auth/logout', headers: { cookie, origin: 'https://malo.example' } });
  assert.equal(csrf.statusCode, 403);
  assert.equal(JSON.parse(csrf.body).code, 'FORBIDDEN_ORIGIN');
  await app.close();
  await db.close();
});
