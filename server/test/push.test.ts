import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { openDb } from '../src/db.ts';
import { seed } from '../src/seed.ts';
import { buildApp } from '../src/app.ts';
import { validatePushResponse } from '../src/schemas.ts';
import { withValidPayload } from './fixtures.ts';

const hogarAnaId = '1a1a1a1a-0000-0000-0000-000000000001';
const hogarCarlaId = '1c1c1c1c-0000-0000-0000-000000000002';
const anaId = 'a1a1a1a1-0000-0000-0000-000000000001';
const carlaId = 'c1c1c1c1-0000-0000-0000-000000000005';
const deviceId = 'dev-001';

function makeOperation(overrides: Record<string, unknown> = {}) {
  return withValidPayload({
    operationId: '550e8400-e29b-41d4-a716-446655440001',
    scopeId: hogarAnaId,
    entityId: '650e8400-e29b-41d4-a716-446655440001',
    entityType: 'task',
    action: 'create',
    baseVersion: null,
    dependsOn: [],
    payload: { title: 'Tarea de prueba' },
    createdAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  });
}

test('POST /sync/push — crear tarea → applied v1', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const res = await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [makeOperation()] },
  });

  assert.strictEqual(res.statusCode, 200);
  const body = JSON.parse(res.body);
  assert.strictEqual(body.results['550e8400-e29b-41d4-a716-446655440001'].status, 'applied');
  assert.strictEqual(body.results['550e8400-e29b-41d4-a716-446655440001'].version, 1);

  // Validate response against schema
  assert.ok(validatePushResponse(body), 'Respuesta no valida contra push-response.json');

  await app.close();
  await db.close();
});

test('POST /sync/push — reenviar idéntica → mismo resultado', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const op = makeOperation();
  await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [op] },
  });

  const res2 = await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [op] },
  });

  assert.strictEqual(res2.statusCode, 200);
  const body = JSON.parse(res2.body);
  assert.strictEqual(body.results['550e8400-e29b-41d4-a716-446655440001'].status, 'applied');
  assert.strictEqual(body.results['550e8400-e29b-41d4-a716-446655440001'].version, 1);

  await app.close();
  await db.close();
});

test('POST /sync/push — mismo id con payload distinto → INVALID_OPERATION_REUSE', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const op1 = makeOperation();
  await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [op1] },
  });

  const op2 = makeOperation({ payload: { title: 'Payload diferente' } });
  const res2 = await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [op2] },
  });

  assert.strictEqual(res2.statusCode, 200);
  const body = JSON.parse(res2.body);
  assert.strictEqual(body.results['550e8400-e29b-41d4-a716-446655440001'].status, 'rejected');
  assert.strictEqual(body.results['550e8400-e29b-41d4-a716-446655440001'].code, 'INVALID_OPERATION_REUSE');

  await app.close();
  await db.close();
});

test('POST /sync/push — update con baseVersion antigua → conflict con current', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Crear entidad v1
  const createOp = makeOperation({ action: 'create', baseVersion: null });
  const createRes = await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [createOp] },
  });
  assert.strictEqual(JSON.parse(createRes.body).results[createOp.operationId].status, 'applied');

  // Update con baseVersion = 1 pero la entidad está en v1, debería aplicar.
  // Para forzar conflict, actualizo a v2 primero, luego intento con baseVersion=1.
  const updateV2 = {
    ...makeOperation({
      action: 'update',
      baseVersion: 1,
      payload: { title: 'Tarea actualizada v2' },
    }),
    operationId: '550e8400-e29b-41d4-a716-446655440002',
  };
  const resV2 = await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [updateV2] },
  });
  assert.strictEqual(JSON.parse(resV2.body).results[updateV2.operationId].status, 'applied');

  // Ahora intento update con baseVersion=1 (la entidad está en v2)
  const conflictOp = {
    ...makeOperation({
      action: 'update',
      baseVersion: 1,
      payload: { title: 'Intento conflict' },
    }),
    operationId: '550e8400-e29b-41d4-a716-446655440003',
  };
  const resConflict = await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [conflictOp] },
  });

  assert.strictEqual(resConflict.statusCode, 200);
  const body = JSON.parse(resConflict.body);
  assert.strictEqual(body.results[conflictOp.operationId].status, 'conflict');
  assert.strictEqual(body.results[conflictOp.operationId].current.version, 2);
  assert.strictEqual(body.results[conflictOp.operationId].current.data.title, 'Tarea actualizada v2');

  await app.close();
  await db.close();
});

test('POST /sync/push — update correcto → v2', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Crear entidad v1
  const createOp = makeOperation({
    operationId: '550e8400-e29b-41d4-a716-446655440010',
  });
  await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [createOp] },
  });

  // Update a v2
  const updateOp = {
    ...makeOperation({
      action: 'update',
      baseVersion: 1,
      payload: { title: 'Tarea actualizada' },
    }),
    operationId: '550e8400-e29b-41d4-a716-446655440011',
  };
  const res = await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [updateOp] },
  });

  assert.strictEqual(res.statusCode, 200);
  const body = JSON.parse(res.body);
  assert.strictEqual(body.results[updateOp.operationId].status, 'applied');
  assert.strictEqual(body.results[updateOp.operationId].version, 2);

  await app.close();
  await db.close();
});

test('POST /sync/push — dependencia ausente → waiting_dependency; tras aplicar, reintento → applied', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const depId = '550e8400-e29b-41d4-a716-446655440020';
  const childId = '550e8400-e29b-41d4-a716-446655440021';

  // Primera petición: child depende de dep que no existe
  const childOp = makeOperation({
    operationId: childId,
    action: 'create',
    dependsOn: [depId],
    entityId: '650e8400-e29b-41d4-a716-446655440021',
  });
  const resWaiting = await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [childOp] },
  });

  assert.strictEqual(resWaiting.statusCode, 200);
  const body1 = JSON.parse(resWaiting.body);
  assert.strictEqual(body1.results[childId].status, 'waiting_dependency');

  // Aplicar la dependencia
  const depOp = makeOperation({
    operationId: depId,
    entityId: '650e8400-e29b-41d4-a716-446655440020',
  });
  const resDep = await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [depOp] },
  });
  assert.strictEqual(JSON.parse(resDep.body).results[depId].status, 'applied');

  // Reintentar el child
  const resRetry = await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [childOp] },
  });

  assert.strictEqual(resRetry.statusCode, 200);
  const body2 = JSON.parse(resRetry.body);
  assert.strictEqual(body2.results[childId].status, 'applied');
  assert.strictEqual(body2.results[childId].version, 1);

  await app.close();
  await db.close();
});

test('POST /sync/push — markPurchased dos veces (segunda con baseVersion antigua) → applied sin subir versión', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const entityId = '650e8400-e29b-41d4-a716-446655440030';
  const opId1 = '550e8400-e29b-41d4-a716-446655440031';
  const opId2 = '550e8400-e29b-41d4-a716-446655440032';
  const opId3 = '550e8400-e29b-41d4-a716-446655440033';

  // Crear shoppingItem no comprado
  const createOp = makeOperation({
    operationId: opId1,
    entityType: 'shoppingItem',
    entityId,
    action: 'create',
    payload: { name: 'Leche' },
  });
  await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [createOp] },
  });

  // markPurchased en v1
  const mark1Op = {
    ...makeOperation({
      operationId: opId3,
      entityType: 'shoppingItem',
      entityId,
      action: 'markPurchased',
      baseVersion: 1,
    }),
  };
  const res1 = await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [mark1Op] },
  });
  assert.strictEqual(JSON.parse(res1.body).results[opId3].status, 'applied');
  assert.strictEqual(JSON.parse(res1.body).results[opId3].version, 2);

  // markPurchased de nuevo con baseVersion=1 (antigua) → idempotente
  const mark2Op = {
    ...makeOperation({
      operationId: opId2,
      entityType: 'shoppingItem',
      entityId,
      action: 'markPurchased',
      baseVersion: 1,
    }),
  };
  const res2 = await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [mark2Op] },
  });

  assert.strictEqual(res2.statusCode, 200);
  const body = JSON.parse(res2.body);
  assert.strictEqual(body.results[opId2].status, 'applied');
  assert.strictEqual(body.results[opId2].version, 2); // misma versión, no sube

  await app.close();
  await db.close();
});

test('POST /sync/push — markPurchased sobre artículo borrado → ENTITY_NOT_FOUND', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const entityId = '650e8400-e29b-41d4-a716-446655440040';
  const createOp = makeOperation({
    operationId: '550e8400-e29b-41d4-a716-446655440041',
    entityType: 'shoppingItem',
    entityId,
  });
  await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [createOp] },
  });

  // Delete
  const deleteOp = {
    ...makeOperation({
      operationId: '550e8400-e29b-41d4-a716-446655440042',
      entityType: 'shoppingItem',
      entityId,
      action: 'delete',
      baseVersion: 1,
    }),
  };
  await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [deleteOp] },
  });

  // markPurchased sobre borrado
  const markOp = {
    ...makeOperation({
      operationId: '550e8400-e29b-41d4-a716-446655440043',
      entityType: 'shoppingItem',
      entityId,
      action: 'markPurchased',
      baseVersion: 1,
    }),
  };
  const res = await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [markOp] },
  });

  assert.strictEqual(res.statusCode, 200);
  const body = JSON.parse(res.body);
  assert.strictEqual(body.results[markOp.operationId].status, 'rejected');
  assert.strictEqual(body.results[markOp.operationId].code, 'ENTITY_NOT_FOUND');

  await app.close();
  await db.close();
});

test('POST /sync/push — Carla al Hogar Ana → NOT_FOUND', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const op = makeOperation({ scopeId: hogarAnaId });
  const res = await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': carlaId, 'content-type': 'application/json' },
    body: { deviceId, operations: [op] },
  });

  assert.strictEqual(res.statusCode, 200);
  const body = JSON.parse(res.body);
  assert.strictEqual(body.results[op.operationId].status, 'rejected');
  assert.strictEqual(body.results[op.operationId].code, 'NOT_FOUND');

  await app.close();
  await db.close();
});

test('POST /sync/push — cuerpo inválido → 400', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const res = await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { deviceId: '', operations: [] },
  });

  assert.strictEqual(res.statusCode, 400);
  const body = JSON.parse(res.body);
  assert.strictEqual(body.code, 'VALIDATION_FAILED');
  assert.ok(Array.isArray(body.details));

  await app.close();
  await db.close();
});

test('POST /sync/push — mismo id y payload pero otra baseVersion → INVALID_OPERATION_REUSE', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });
  const send = async (operations: unknown[]) => {
    const res = await app.inject({ method: 'POST', url: '/sync/push', headers: { 'x-test-account': anaId, 'content-type': 'application/json' }, body: { deviceId, operations } });
    return JSON.parse(res.body);
  };
  await send([makeOperation()]);
  const upd = makeOperation({ operationId: '550e8400-e29b-41d4-a716-4466554400aa', action: 'update', baseVersion: 1, payload: { title: 'Otra' } });
  await send([upd]);
  const reused = await send([{ ...upd, baseVersion: 2 }]);
  assert.deepStrictEqual(reused.results['550e8400-e29b-41d4-a716-4466554400aa'], { status: 'rejected', code: 'INVALID_OPERATION_REUSE' });
  await app.close();
  await db.close();
});
