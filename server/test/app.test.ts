import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { openDb } from '../src/db.ts';
import { seed } from '../src/seed.ts';
import { buildApp } from '../src/app.ts';

test('GET /health returns ok', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const res = await app.inject({ method: 'GET', url: '/health' });
  assert.strictEqual(res.statusCode, 200);
  assert.deepStrictEqual(JSON.parse(res.body), { ok: true, version: '0.1.0' });

  await app.close();
  await db.close();
});

test('GET /me without x-test-account returns 401', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const res = await app.inject({ method: 'GET', url: '/me' });
  assert.strictEqual(res.statusCode, 401);
  assert.deepStrictEqual(JSON.parse(res.body), { code: 'UNAUTHENTICATED' });

  await app.close();
  await db.close();
});

test('GET /me as Ana returns home with admin role', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const res = await app.inject({
    method: 'GET',
    url: '/me',
    headers: { 'x-test-account': 'a1a1a1a1-0000-0000-0000-000000000001' }
  });
  assert.strictEqual(res.statusCode, 200);
  const body = JSON.parse(res.body);
  assert.strictEqual(body.account.displayName, 'Ana');
  assert.strictEqual(body.account.isMinor, false);
  assert.strictEqual(body.memberships.length, 1);
  assert.strictEqual(body.memberships[0].role, 'admin');
  assert.strictEqual(body.memberships[0].householdName, 'Hogar Ana');

  await app.close();
  await db.close();
});

test('GET /me as Carla does not see Hogar Ana', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const res = await app.inject({
    method: 'GET',
    url: '/me',
    headers: { 'x-test-account': 'c1c1c1c1-0000-0000-0000-000000000005' }
  });
  assert.strictEqual(res.statusCode, 200);
  const body = JSON.parse(res.body);
  assert.strictEqual(body.account.displayName, 'Carla');
  assert.strictEqual(body.memberships.length, 1);
  assert.strictEqual(body.memberships[0].householdName, 'Hogar Carla');

  await app.close();
  await db.close();
});

test('cabecera con un valor que no es UUID → 401 sin error de base de datos', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });
  const res = await app.inject({ method: 'GET', url: '/me', headers: { 'x-test-account': "x' OR 1=1 --" } });
  assert.equal(res.statusCode, 401);
  assert.deepEqual(res.json(), { code: 'UNAUTHENTICATED' });
  await app.close();
  await db.close();
});

test('CORS: origen de la PWA admitido en la comprobación previa y en la respuesta; otro origen no', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db, corsOrigins: ['https://pwa.ejemplo.test'] });
  const ana = 'a1a1a1a1-0000-0000-0000-000000000001';

  const pre = await app.inject({
    method: 'OPTIONS',
    url: '/sync/push',
    headers: { origin: 'https://pwa.ejemplo.test', 'access-control-request-method': 'POST' },
  });
  assert.strictEqual(pre.statusCode, 204);
  assert.strictEqual(pre.headers['access-control-allow-origin'], 'https://pwa.ejemplo.test');
  assert.match(String(pre.headers['access-control-allow-headers']), /x-test-account/);

  const me = await app.inject({ method: 'GET', url: '/me', headers: { origin: 'https://pwa.ejemplo.test', 'x-test-account': ana } });
  assert.strictEqual(me.statusCode, 200);
  assert.strictEqual(me.headers['access-control-allow-origin'], 'https://pwa.ejemplo.test');

  const other = await app.inject({ method: 'OPTIONS', url: '/sync/push', headers: { origin: 'https://otro.test' } });
  assert.strictEqual(other.headers['access-control-allow-origin'], undefined);
  assert.strictEqual(other.headers['access-control-allow-headers'], undefined);

  await app.close();
  await db.close();
});
