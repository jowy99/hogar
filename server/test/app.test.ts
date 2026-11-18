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

test('POST /attachments con cuerpo no JSON devuelve 4xx/500 sin stack ni message ni TypeError', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const res = await app.inject({
    method: 'POST',
    url: '/attachments',
    headers: { 'content-type': 'text/plain', 'x-test-account': 'a1a1a1a1-0000-0000-0000-000000000001' },
    body: 'esto no es json',
  });

  assert.ok(res.statusCode >= 400, `Se esperaba 4xx/500, got ${res.statusCode}`);
  const body = res.body;
  assert.ok(!body.includes('stack'), 'El cuerpo no debe contener "stack"');
  assert.ok(!body.includes('TypeError'), 'El cuerpo no debe contener "TypeError"');
  assert.ok(!body.match(/"message"/), 'El cuerpo no debe contener la clave "message"');

  await app.close();
  await db.close();
});

test('push: reusar id de entidad borrada → VALIDATION_FAILED', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });
  const ana = 'a1a1a1a1-0000-0000-0000-000000000001';
  const hogarAnaId = '1a1a1a1a-0000-0000-0000-000000000001';
  const deviceId = 'dev-001';
  const entityId = '650e8400-e29b-41d4-a716-446655440001';

  // 1) Crear entidad con un id concreto
  await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': ana, 'content-type': 'application/json' },
    body: {
      deviceId,
      operations: [{
        operationId: '550e8400-e29b-41d4-a716-446655440001',
        scopeId: hogarAnaId,
        entityId,
        entityType: 'task',
        action: 'create',
        baseVersion: null,
        dependsOn: [],
        payload: { title: 'Tarea original', date: '2026-11-11', assigneeId: ana, done: false },
        createdAt: '2025-01-01T00:00:00.000Z',
      }],
    },
  });

  // 2) Borrar la entidad (mark deleted)
  await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': ana, 'content-type': 'application/json' },
    body: {
      deviceId,
      operations: [{
        operationId: '550e8400-e29b-41d4-a716-446655440002',
        scopeId: hogarAnaId,
        entityId,
        entityType: 'task',
        action: 'delete',
        baseVersion: 1,
        dependsOn: [],
        payload: {},
        createdAt: '2025-01-02T00:00:00.000Z',
      }],
    },
  });

  // 3) Reintentar crear otra entidad con el mismo id
  const res = await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': ana, 'content-type': 'application/json' },
    body: {
      deviceId,
      operations: [{
        operationId: '550e8400-e29b-41d4-a716-446655440003',
        scopeId: hogarAnaId,
        entityId,
        entityType: 'task',
        action: 'create',
        baseVersion: null,
        dependsOn: [],
        payload: { title: 'Tarea duplicada', date: '2026-11-11', assigneeId: ana, done: false },
        createdAt: '2025-01-03T00:00:00.000Z',
      }],
    },
  });

  assert.strictEqual(res.statusCode, 200);
  const body = JSON.parse(res.body);
  assert.strictEqual(body.results['550e8400-e29b-41d4-a716-446655440003'].status, 'rejected');
  assert.strictEqual(body.results['550e8400-e29b-41d4-a716-446655440003'].code, 'VALIDATION_FAILED');

  await app.close();
  await db.close();
});

// NOTA: la prueba de `x-content-type-options: nosniff` en GET /attachments/:id/content
// requiere reservar y subir un JPEG completo; se omite por complejidad.

test('reservar una foto PNG o HEIC se rechaza: el contrato solo admite JPEG (S-04)', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });
  for (const mime of ['image/png', 'image/heic']) {
    const res = await app.inject({
      method: 'POST', url: '/attachments',
      headers: { 'x-test-account': 'a1a1a1a1-0000-0000-0000-000000000001' },
      payload: { attachmentId: crypto.randomUUID(), householdId: '1a1a1a1a-0000-0000-0000-000000000001', recipeId: crypto.randomUUID(), mime, size: 100 },
    });
    assert.strictEqual(res.statusCode, 400, mime);
  }
  await app.close();
  await db.close();
});
