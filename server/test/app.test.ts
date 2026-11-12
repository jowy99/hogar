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
