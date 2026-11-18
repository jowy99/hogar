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
import { createHash } from 'node:crypto';
import { checkCode, createAccount, createSession, saveCode } from '../src/auth/store.ts';
import { hashPassword, hmacCode } from '../src/auth/crypto.ts';

const PASSWORD = 'una frase larga y segura';
const ORIGIN = 'http://localhost:5173';

/** Token ficticio «tipo:nonce»: el verificador de prueba devuelve el nonce que lleva dentro. */
const google: IdTokenVerifier = async (t) => {
  const [kind, nonce] = t.split(':');
  if (kind === 'bueno') return { subject: 'g-1', email: 'ana@ejemplo.es', emailVerified: true, name: 'Ana', nonce };
  if (kind === 'sin-verificar') return { subject: 'g-2', email: 'leo@ejemplo.es', emailVerified: false, nonce };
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
  /** Entrada con Google como la hace la app: pide nonce, el proveedor lo mete en el token y se envía con la cookie. */
  const oauthGoogle = async (kind: string) => {
    const n = await app.inject({ method: 'POST', url: '/auth/oauth/nonce' });
    const nonce = JSON.parse(n.body).nonce as string;
    return app.inject({ method: 'POST', url: '/auth/oauth/google', payload: { idToken: `${kind}:${nonce}` }, headers: { cookie: `oidc_nonce=${nonce}` } });
  };
  return { db, mailer, app, post, session, close, oauthGoogle };
}

const setCookie = (res: { headers: Record<string, unknown> }) => String(res.headers['set-cookie'] ?? '');
const sid = (res: { headers: Record<string, unknown> }) => decodeURIComponent(setCookie(res).match(/sid=([^;]*)/)?.[1] ?? '');
const lastCode = (mailer: { sent: { text: string }[] }) => mailer.sent.at(-1)?.text.match(/\d{6}/)?.[0] ?? '';
const body = (res: { body: string }) => JSON.parse(res.body);
type Post = (u: string, p: unknown, cookie?: string) => ReturnType<ReturnType<typeof Fastify>['inject']>;
const register = (post: Post, email = 'ana@ejemplo.es', password = PASSWORD) => post('/auth/register', { name: 'Ana', email, password });
/** Registro completo: pide el alta y la confirma con el código que llega al correo. Devuelve la respuesta de la confirmación (con cookie). */
async function signUp(t: { post: Post; mailer: { sent: { text: string }[] } }, email = 'ana@ejemplo.es', password = PASSWORD) {
  const reg = await register(t.post, email, password);
  assert.equal(reg.statusCode, 202);
  return t.post('/auth/code/verify', { email, code: lastCode(t.mailer), purpose: 'verify' });
}

test('registro: 202 sin sesión ni cuenta hasta confirmar el código; al confirmar, cuenta verificada y cookie segura', async () => {
  const t = await setup();
  const reg = await register(t.post);
  assert.equal(reg.statusCode, 202);
  assert.equal(setCookie(reg), '');
  assert.equal(t.mailer.sent.length, 1);
  assert.equal((await t.post('/auth/login', { email: 'ana@ejemplo.es', password: PASSWORD })).statusCode, 401, 'sin confirmar no se entra');
  const ok = await t.post('/auth/code/verify', { email: 'ana@ejemplo.es', code: lastCode(t.mailer), purpose: 'verify' });
  assert.equal(ok.statusCode, 200);
  assert.equal(body(ok).account.emailVerified, true);
  const c = setCookie(ok);
  assert.match(c, /HttpOnly/); assert.match(c, /SameSite=Lax/); assert.match(c, /Secure/);
  assert.equal(ok.headers['cache-control'], 'no-store');
  assert.equal((await t.post('/auth/login', { email: 'ana@ejemplo.es', password: PASSWORD })).statusCode, 200);
  await t.close();
});

test('registro: valida nombre, correo y contraseña', async () => {
  const t = await setup();
  assert.deepEqual(body(await t.post('/auth/register', { name: 'Ana', email: 'ana@ejemplo.es', password: 'corta' })), { code: 'VALIDATION_FAILED', field: 'password' });
  assert.deepEqual(body(await t.post('/auth/register', { name: 'Ana', email: 'no-es-correo', password: PASSWORD })), { code: 'VALIDATION_FAILED', field: 'email' });
  assert.deepEqual(body(await t.post('/auth/register', { name: '  ', email: 'ana@ejemplo.es', password: PASSWORD })), { code: 'VALIDATION_FAILED', field: 'name' });
  await t.close();
});

test('registro de un correo que ya tiene cuenta: misma respuesta, sin cambiar nada y con aviso al titular', async () => {
  const t = await setup();
  await signUp(t);
  const again = await register(t.post, 'ANA@Ejemplo.es', 'otra frase distinta y larga');
  assert.equal(again.statusCode, 202);
  assert.deepEqual(body(again), body(await register(t.post, 'nueva@ejemplo.es')));
  assert.match(t.mailer.sent.find((m) => /Ya tienes una cuenta/.test((m as { subject?: string }).subject ?? ''))?.text ?? '', /ya tienes una/);
  assert.equal((await t.post('/auth/login', { email: 'ana@ejemplo.es', password: 'otra frase distinta y larga' })).statusCode, 401);
  assert.equal((await t.post('/auth/login', { email: 'ana@ejemplo.es', password: PASSWORD })).statusCode, 200);
  await t.close();
});

test('secuestro previo por registro: la contraseña del atacante nunca llega a valer', async () => {
  const t = await setup();
  await register(t.post, 'ana@ejemplo.es', 'contraseña del atacante 1');
  const victim = await signUp(t, 'ana@ejemplo.es', PASSWORD);
  assert.equal(victim.statusCode, 200);
  assert.equal((await t.post('/auth/login', { email: 'ana@ejemplo.es', password: 'contraseña del atacante 1' })).statusCode, 401);
  assert.equal((await t.post('/auth/login', { email: 'ana@ejemplo.es', password: PASSWORD })).statusCode, 200);
  await t.close();
});

test('sesión: con cookie devuelve la cuenta; sin cookie 401', async () => {
  const t = await setup();
  const reg = await signUp(t);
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
  await signUp(t);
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
  await signUp(t);
  for (let i = 0; i < 5; i++) assert.equal((await t.post('/auth/login', { email: 'ana@ejemplo.es', password: 'otra frase distinta' })).statusCode, 401);
  const res = await t.post('/auth/login', { email: 'ana@ejemplo.es', password: PASSWORD });
  assert.equal(res.statusCode, 429);
  assert.equal(body(res).code, 'RATE_LIMITED');
  assert.ok(Number(res.headers['retry-after']) > 0);
  await t.close();
});

test('código por correo: entra, no se reutiliza y no revela cuentas inexistentes', async () => {
  const t = await setup();
  await signUp(t);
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
  await signUp(t);
  await t.post('/auth/code/request', { email: 'ana@ejemplo.es' });
  const code = lastCode(t.mailer);
  const wrong = code === '000000' ? '111111' : '000000';
  for (let i = 0; i < 5; i++) await t.post('/auth/code/verify', { email: 'ana@ejemplo.es', code: wrong });
  // El 6.º intento lo para también el límite por correo (429); en ningún caso entra.
  assert.notEqual((await t.post('/auth/code/verify', { email: 'ana@ejemplo.es', code })).statusCode, 200);
  await t.close();
});

test('Google: crea la cuenta, la reutiliza y rechaza tokens malos o sin verificar', async () => {
  const t = await setup();
  const first = await t.oauthGoogle('bueno');
  assert.equal(first.statusCode, 200);
  assert.equal(body(first).created, true);
  const second = await t.oauthGoogle('bueno');
  assert.equal(body(second).created, false);
  assert.equal(body(second).account.id, body(first).account.id);
  for (const idToken of ['malo', 'sin-verificar']) {
    const res = await t.oauthGoogle(idToken);
    assert.equal(res.statusCode, 401);
    assert.equal(body(res).code, 'INVALID_TOKEN');
  }
  await t.close();
});

test('cuenta antigua sin verificar: Google o un código de entrada anulan la contraseña y las sesiones previas', async () => {
  for (const via of ['google', 'code'] as const) {
    const t = await setup();
    const legacy = await createAccount(t.db, { name: 'Ana', email: 'ana@ejemplo.es', passwordHash: await hashPassword('contraseña del atacante 1'), verified: false });
    const { token } = await createSession(t.db, { accountId: legacy.id, ttlMs: 60_000 });
    let res;
    if (via === 'google') {
      res = await t.oauthGoogle('bueno');
    } else {
      await t.post('/auth/code/request', { email: 'ana@ejemplo.es' });
      res = await t.post('/auth/code/verify', { email: 'ana@ejemplo.es', code: lastCode(t.mailer) });
    }
    assert.equal(res.statusCode, 200, via);
    assert.equal(body(res).account.id, legacy.id);
    assert.equal(body(res).account.emailVerified, true);
    assert.equal((await t.session(token)).statusCode, 401, `${via}: la sesión previa queda revocada`);
    await t.close();
  }
});

test('Google: sin nonce, con otro nonce o reutilizando el token → INVALID_TOKEN; la cookie de sesión convive con la del nonce', async () => {
  const t = await setup();
  const n = await t.app.inject({ method: 'POST', url: '/auth/oauth/nonce' });
  const nonce = body(n).nonce as string;
  assert.match(setCookie(n), /oidc_nonce=[^;]+; Path=\/auth\/oauth; HttpOnly; SameSite=Lax; Max-Age=600; Secure/);
  const google = (idToken: string, cookie?: string) =>
    t.app.inject({ method: 'POST', url: '/auth/oauth/google', payload: { idToken }, headers: cookie ? { cookie } : {} });

  assert.equal((await google('bueno')).statusCode, 401, 'token sin nonce ni cookie');
  assert.equal((await google(`bueno:${nonce}`)).statusCode, 401, 'token de otro navegador: sin la cookie');
  assert.equal((await google('bueno:otro', `oidc_nonce=${nonce}`)).statusCode, 401, 'nonce distinto');

  const ok = await google(`bueno:${nonce}`, `oidc_nonce=${nonce}`);
  assert.equal(ok.statusCode, 200);
  const cookies = ([] as string[]).concat(ok.headers['set-cookie'] as string | string[]);
  assert.ok(cookies.some((c) => c.startsWith('sid=') && c.length > 10), 'abre sesión');
  assert.ok(cookies.some((c) => c.startsWith('oidc_nonce=;')), 'borra el nonce');

  // El hash SHA-256 en hexadecimal (Apple en apps nativas) también vale.
  const n2 = body(await t.app.inject({ method: 'POST', url: '/auth/oauth/nonce' })).nonce as string;
  const hashed = createHash('sha256').update(n2).digest('hex');
  assert.equal((await google(`bueno:${hashed}`, `oidc_nonce=${n2}`)).statusCode, 200);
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
  const reg = await signUp(t);
  assert.equal((await t.post('/auth/password/forgot', { email: 'ana@ejemplo.es' })).statusCode, 202);
  const text = t.mailer.sent.at(-1)!.text;
  assert.match(text, /https:\/\/casa\.ejemplo\.es\/#restablecer=/);
  const token = decodeURIComponent(text.match(/restablecer=(\S+)/)![1]);
  const NEW = 'otra frase nueva y larga';
  const weak = await t.post('/auth/password/reset', { token, password: 'corta' });
  assert.equal(weak.statusCode, 400, 'una contraseña que no cumple no gasta el enlace');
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
  const reg = await signUp(t);
  const res = await t.post('/auth/logout', {}, sid(reg));
  assert.equal(res.statusCode, 204);
  assert.match(setCookie(res), /Max-Age=0/);
  assert.equal((await t.session(sid(reg))).statusCode, 401);
  await t.close();
});

test('la base no guarda tokens ni códigos en claro', async () => {
  const t = await setup();
  await signUp(t);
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
  assert.equal((await app.inject({ method: 'POST', url: '/auth/register', headers: { origin: ORIGIN }, payload: { name: 'Pruebas', email: 'prueba@ejemplo.es', password: PASSWORD } })).statusCode, 202);
  const reg = await app.inject({ method: 'POST', url: '/auth/code/verify', headers: { origin: ORIGIN }, payload: { email: 'prueba@ejemplo.es', code: lastCode(mailer), purpose: 'verify' } });
  assert.equal(reg.statusCode, 200);
  const cookie = `sid=${sid(reg)}`;
  assert.equal((await app.inject({ method: 'GET', url: '/me', headers: { cookie } })).statusCode, 200);
  assert.equal((await app.inject({ method: 'GET', url: '/me' })).statusCode, 401);
  const testHeader = await app.inject({ method: 'GET', url: '/me', headers: { 'x-test-account': 'a1a1a1a1-0000-0000-0000-000000000001' } });
  assert.equal(testHeader.statusCode, 401, 'sin ALLOW_TEST_IDENTITY la cabecera de prueba no identifica');
  assert.equal((await app.inject({ method: 'GET', url: '/me', headers: { cookie: 'sid=%' } })).statusCode, 401, 'una cookie mal formada no rompe el servidor');
  const csrf = await app.inject({ method: 'POST', url: '/auth/logout', headers: { cookie, origin: 'https://malo.example' } });
  assert.equal(csrf.statusCode, 403);
  assert.equal(JSON.parse(csrf.body).code, 'FORBIDDEN_ORIGIN');
  await app.close();
  await db.close();
});

test('intentos de código simultáneos no pasan del máximo', async () => {
  const db = await openDb();
  const secret = 'secreto-de-prueba';
  await saveCode(db, { email: 'ana@ejemplo.es', purpose: 'login', codeHash: hmacCode(secret, 'ana@ejemplo.es', '123456'), ttlMs: 60_000 });
  const wrong = hmacCode(secret, 'ana@ejemplo.es', '000000');
  await Promise.all(Array.from({ length: 30 }, () => checkCode(db, { email: 'ana@ejemplo.es', purpose: 'login', codeHash: wrong, maxAttempts: 5 })));
  const [row] = (await db.query('SELECT attempts FROM login_codes')) as { attempts: number }[];
  assert.equal(row.attempts, 5);
  assert.equal(await checkCode(db, { email: 'ana@ejemplo.es', purpose: 'login', codeHash: hmacCode(secret, 'ana@ejemplo.es', '123456'), maxAttempts: 5 }), null);
  await db.close();
});
