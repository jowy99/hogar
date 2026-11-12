import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { openDb } from '../src/db.ts';
import { seed } from '../src/seed.ts';
import { buildApp } from '../src/app.ts';

const hogarAnaId = '1a1a1a1a-0000-0000-0000-000000000001';
const anaId = 'a1a1a1a1-0000-0000-0000-000000000001';
const leoId = 'e1e1e1e1-0000-0000-0000-000000000003';
const noraId = 'e1e1e1e1-0000-0000-0000-000000000004';
const brunoId = 'b1b1b1b1-0000-0000-0000-000000000002';
const carlaId = 'c1c1c1c1-0000-0000-0000-000000000005';
const deviceId = 'dev-001';

function makeOp(overrides: Record<string, unknown> = {}) {
  return {
    operationId: '550e8400-e29b-41d4-a716-446655440001',
    scopeId: hogarAnaId,
    entityId: '650e8400-e29b-41d4-a716-446655440001',
    entityType: 'task',
    action: 'create',
    baseVersion: null,
    dependsOn: [],
    payload: { title: 'Tarea' },
    createdAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  };
}

async function push(app: ReturnType<typeof buildApp>, accountId: string, ops: Record<string, unknown>[]) {
  const res = await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': accountId, 'content-type': 'application/json' },
    body: { deviceId, operations: ops },
  });
  return JSON.parse(res.body);
}

// ── P-07: minor permissions ──────────────────────────────────────────

test('P-07 — Nora update tarea ajena → FORBIDDEN', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Crear tarea asignada a Ana
  const createOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440100',
    entityId: '650e8400-e29b-41d4-a716-446655440100',
    payload: { title: 'Tarea Ana', assigneeId: anaId },
  });
  await push(app, anaId, [createOp]);

  // Nora intenta actualizarla
  const updOp = {
    ...makeOp({
      operationId: '550e8400-e29b-41d4-a716-446655440101',
      entityId: '650e8400-e29b-41d4-a716-446655440100',
      action: 'update',
      baseVersion: 1,
      payload: { title: 'Tarea Ana actualizada', assigneeId: anaId },
    }),
  };
  const body = await push(app, noraId, [updOp]);
  assert.strictEqual(body.results['550e8400-e29b-41d4-a716-446655440101'].status, 'rejected');
  assert.strictEqual(body.results['550e8400-e29b-41d4-a716-446655440101'].code, 'FORBIDDEN');

  await app.close();
  await db.close();
});

test('P-07 — Nora update tarea propia → applied', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Crear tarea asignada a Nora
  const createOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440110',
    entityId: '650e8400-e29b-41d4-a716-446655440110',
    payload: { title: 'Tarea Nora', assigneeId: noraId },
  });
  await push(app, anaId, [createOp]);

  // Nora actualiza su tarea
  const updOp = {
    ...makeOp({
      operationId: '550e8400-e29b-41d4-a716-446655440111',
      entityId: '650e8400-e29b-41d4-a716-446655440110',
      action: 'update',
      baseVersion: 1,
      payload: { title: 'Tarea Nora completada', assigneeId: noraId },
    }),
  };
  const body = await push(app, noraId, [updOp]);
  assert.strictEqual(body.results['550e8400-e29b-41d4-a716-446655440111'].status, 'applied');
  assert.strictEqual(body.results['550e8400-e29b-41d4-a716-446655440111'].version, 2);

  await app.close();
  await db.close();
});

// ── P-06: audiencia con accounts whitelist ───────────────────────────

test('P-06 — Nora update evento soloMe Ana,Leo → NOT_FOUND', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Evento creado por Ana con audiencia restringida a Ana y Leo
  const createOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440200',
    entityId: '650e8400-e29b-41d4-a716-446655440200',
    payload: {
      title: 'Dentista de Nora',
      audience: { household: false, roles: [], accounts: [anaId, leoId], excluded: [], onlyMe: false },
      ownerId: anaId,
    },
  });
  await push(app, anaId, [createOp]);

  // Nora intenta actualizar → no la ve → NOT_FOUND
  const updNora = {
    ...makeOp({
      operationId: '550e8400-e29b-41d4-a716-446655440201',
      entityId: '650e8400-e29b-41d4-a716-446655440200',
      action: 'update',
      baseVersion: 1,
      payload: { title: 'Cambiado por Nora' },
    }),
  };
  const bodyNora = await push(app, noraId, [updNora]);
  assert.strictEqual(bodyNora.results['550e8400-e29b-41d4-a716-446655440201'].status, 'rejected');
  assert.strictEqual(bodyNora.results['550e8400-e29b-41d4-a716-446655440201'].code, 'NOT_FOUND');

  // Leo sí puede actualizar
  const updLeo = {
    ...makeOp({
      operationId: '550e8400-e29b-41d4-a716-446655440202',
      entityId: '650e8400-e29b-41d4-a716-446655440200',
      action: 'update',
      baseVersion: 1,
      payload: { title: 'Cambiado por Leo' },
    }),
  };
  const bodyLeo = await push(app, leoId, [updLeo]);
  assert.strictEqual(bodyLeo.results['550e8400-e29b-41d4-a716-446655440202'].status, 'applied');
  assert.strictEqual(bodyLeo.results['550e8400-e29b-41d4-a716-446655440202'].version, 2);

  await app.close();
  await db.close();
});

// ── P-02: audiencia con excluded ─────────────────────────────────────

test('P-02 — Leo update evento con excluded:[Leo] → NOT_FOUND', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Evento household:true pero excluye a Leo
  const createOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440300',
    entityId: '650e8400-e29b-41d4-a716-446655440300',
    payload: {
      title: 'Evento familiar',
      audience: { household: true, roles: [], accounts: [], excluded: [leoId], onlyMe: false },
      ownerId: anaId,
    },
  });
  await push(app, anaId, [createOp]);

  // Leo intenta actualizar → excluido → NOT_FOUND
  const updLeo = {
    ...makeOp({
      operationId: '550e8400-e29b-41d4-a716-446655440301',
      entityId: '650e8400-e29b-41d4-a716-446655440300',
      action: 'update',
      baseVersion: 1,
      payload: { title: 'Cambiado por Leo' },
    }),
  };
  const bodyLeo = await push(app, leoId, [updLeo]);
  assert.strictEqual(bodyLeo.results['550e8400-e29b-41d4-a716-446655440301'].status, 'rejected');
  assert.strictEqual(bodyLeo.results['550e8400-e29b-41d4-a716-446655440301'].code, 'NOT_FOUND');

  // Bruno sí puede actualizar
  const updBruno = {
    ...makeOp({
      operationId: '550e8400-e29b-41d4-a716-446655440302',
      entityId: '650e8400-e29b-41d4-a716-446655440300',
      action: 'update',
      baseVersion: 1,
      payload: { title: 'Cambiado por Bruno' },
    }),
  };
  const bodyBruno = await push(app, brunoId, [updBruno]);
  assert.strictEqual(bodyBruno.results['550e8400-e29b-41d4-a716-446655440302'].status, 'applied');
  assert.strictEqual(bodyBruno.results['550e8400-e29b-41d4-a716-446655440302'].version, 2);

  await app.close();
  await db.close();
});

// ── Minor: delete y markPurchased de shoppingItem ────────────────────

test('Nora delete shoppingItem → FORBIDDEN; markPurchased → applied', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Crear shoppingItem
  const createOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440400',
    entityId: '650e8400-e29b-41d4-a716-446655440400',
    entityType: 'shoppingItem',
    payload: { name: 'Leche' },
  });
  await push(app, anaId, [createOp]);

  // Nora intenta delete → FORBIDDEN
  const delOp = {
    ...makeOp({
      operationId: '550e8400-e29b-41d4-a716-446655440401',
      entityId: '650e8400-e29b-41d4-a716-446655440400',
      entityType: 'shoppingItem',
      action: 'delete',
      baseVersion: 1,
    }),
  };
  const bodyDel = await push(app, noraId, [delOp]);
  assert.strictEqual(bodyDel.results['550e8400-e29b-41d4-a716-446655440401'].status, 'rejected');
  assert.strictEqual(bodyDel.results['550e8400-e29b-41d4-a716-446655440401'].code, 'FORBIDDEN');

  // Nora markPurchased → applied
  const markOp = {
    ...makeOp({
      operationId: '550e8400-e29b-41d4-a716-446655440402',
      entityId: '650e8400-e29b-41d4-a716-446655440400',
      entityType: 'shoppingItem',
      action: 'markPurchased',
      baseVersion: 1,
    }),
  };
  const bodyMark = await push(app, noraId, [markOp]);
  assert.strictEqual(bodyMark.results['550e8400-e29b-41d4-a716-446655440402'].status, 'applied');
  assert.strictEqual(bodyMark.results['550e8400-e29b-41d4-a716-446655440402'].version, 2);

  await app.close();
  await db.close();
});

// ── P-01a: Bruno quita a Ana → 204 ──────────────────────────────────

test('P-01a — Bruno quita a Ana del hogar → 204', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const res = await app.inject({
    method: 'DELETE',
    url: `/households/${hogarAnaId}/members/${anaId}`,
    headers: { 'x-test-account': brunoId },
  });

  assert.strictEqual(res.statusCode, 204);

  await app.close();
  await db.close();
});

// ── P-01b: Bruno no puede quitarse a sí mismo (último admin) ────────

test('P-01b — Bruno intenta quitarse a sí mismo (último admin) → 403', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Primero quitar a Ana como en P-01a
  await app.inject({
    method: 'DELETE',
    url: `/households/${hogarAnaId}/members/${anaId}`,
    headers: { 'x-test-account': brunoId },
  });

  // Bruno intenta quitarse a sí mismo
  const res = await app.inject({
    method: 'DELETE',
    url: `/households/${hogarAnaId}/members/${brunoId}`,
    headers: { 'x-test-account': brunoId },
  });

  assert.strictEqual(res.statusCode, 403);
  const body = JSON.parse(res.body);
  assert.strictEqual(body.code, 'FORBIDDEN');
  assert.ok(body.message?.includes('al menos un administrador'));

  await app.close();
  await db.close();
});

// ── Leo (no admin) intenta quitar a Nora → 403 ──────────────────────

test('Leo (no admin) quita a Nora → 403', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const res = await app.inject({
    method: 'DELETE',
    url: `/households/${hogarAnaId}/members/${noraId}`,
    headers: { 'x-test-account': leoId },
  });

  assert.strictEqual(res.statusCode, 403);
  const body = JSON.parse(res.body);
  assert.strictEqual(body.code, 'FORBIDDEN');

  await app.close();
  await db.close();
});

// ── Carla (no miembro del hogar de Ana) → 404 ───────────────────────

test('Carla quita a alguien del hogar de Ana → 404', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const res = await app.inject({
    method: 'DELETE',
    url: `/households/${hogarAnaId}/members/${noraId}`,
    headers: { 'x-test-account': carlaId },
  });

  assert.strictEqual(res.statusCode, 404);
  const body = JSON.parse(res.body);
  assert.strictEqual(body.code, 'NOT_FOUND');

  await app.close();
  await db.close();
});

// ── Aislamiento entre hogares ────────────────────────────────────────
test('Ana no puede modificar ni borrar una entidad del Hogar Carla usando su propio hogar como scopeId', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });
  const hogarCarlaId = '1c1c1c1c-0000-0000-0000-000000000002';
  const tareaCarla = '750e8400-e29b-41d4-a716-4466554400c1';

  const created = await push(app, carlaId, [makeOp({ operationId: '550e8400-e29b-41d4-a716-4466554400c1', scopeId: hogarCarlaId, entityId: tareaCarla, payload: { title: 'Privada de Carla' } })]);
  assert.strictEqual(created.results['550e8400-e29b-41d4-a716-4466554400c1'].status, 'applied');

  const upd = await push(app, anaId, [makeOp({ operationId: '550e8400-e29b-41d4-a716-4466554400c2', scopeId: hogarAnaId, entityId: tareaCarla, action: 'update', baseVersion: 1, payload: { title: 'Cambiada por Ana' } })]);
  assert.deepStrictEqual(upd.results['550e8400-e29b-41d4-a716-4466554400c2'], { status: 'rejected', code: 'ENTITY_NOT_FOUND' });

  const del = await push(app, anaId, [makeOp({ operationId: '550e8400-e29b-41d4-a716-4466554400c3', scopeId: hogarAnaId, entityId: tareaCarla, action: 'delete', baseVersion: 1, payload: {} })]);
  assert.deepStrictEqual(del.results['550e8400-e29b-41d4-a716-4466554400c3'], { status: 'rejected', code: 'ENTITY_NOT_FOUND' });

  const rows = await db.query('SELECT data, deleted FROM entities WHERE id = $1', [tareaCarla]) as { data: { title: string }; deleted: boolean }[];
  assert.strictEqual(rows[0].data.title, 'Privada de Carla');
  assert.strictEqual(rows[0].deleted, false);
  await app.close();
  await db.close();
});
