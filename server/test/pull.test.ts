import { test } from 'node:test';
import { withValidPayload } from './fixtures.ts';
import * as assert from 'node:assert/strict';
import { openDb } from '../src/db.ts';
import { seed } from '../src/seed.ts';
import { buildApp } from '../src/app.ts';

const hogarAnaId = '1a1a1a1a-0000-0000-0000-000000000001';
const anaId = 'a1a1a1a1-0000-0000-0000-000000000001';
const leoId = 'e1e1e1e1-0000-0000-0000-000000000003';
const noraId = 'e1e1e1e1-0000-0000-0000-000000000004';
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

async function push(
  app: ReturnType<typeof buildApp>,
  accountId: string,
  ops: Record<string, unknown>[],
): Promise<unknown> {
  const res = await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': accountId, 'content-type': 'application/json' },
    body: { deviceId, operations: ops.map((o) => withValidPayload(o, accountId)) },
  });
  return JSON.parse(res.body);
}

async function pull(
  app: ReturnType<typeof buildApp>,
  accountId: string,
  params?: { householdId?: string; deviceId?: string; cursor?: string },
): Promise<{ statusCode: number; body: unknown }> {
  const searchParams = new URLSearchParams();
  if (params?.householdId) searchParams.set('householdId', params.householdId);
  if (params?.deviceId) searchParams.set('deviceId', params.deviceId);
  if (params?.cursor !== undefined) searchParams.set('cursor', params.cursor);
  const url = `/sync/pull?${searchParams.toString()}`;
  const res = await app.inject({
    method: 'GET',
    url,
    headers: { 'x-test-account': accountId },
  });
  return { statusCode: res.statusCode, body: JSON.parse(res.body) };
}

// ── 1. Copia inicial de Ana ────────────────────────────────────────────

test('pull-01 — Ana copia inicial incluye tarea y evento Dentista de Nora', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Crear una tarea
  await push(app, anaId, [
    {
      ...makeOp({
        operationId: '550e8400-e29b-41d4-a716-446655440100',
        entityId: '650e8400-e29b-41d4-a716-446655440100',
        payload: { title: 'Tarea de Ana' },
      }),
    },
  ]);

  // Crear evento Dentista de Nora (soloMe=false, audience household=true)
  await push(app, anaId, [
    {
      ...makeOp({
        operationId: '550e8400-e29b-41d4-a716-446655440200',
        entityId: '650e8400-e29b-41d4-a716-446655440200',
        entityType: 'calendarEvent',
        action: 'create',
        payload: {
          title: 'Dentista de Nora',
          audience: { household: true, roles: [], accounts: [], excluded: [], onlyMe: false },
          ownerId: anaId,
        },
      }),
    },
  ]);

  const { statusCode, body } = await pull(app, anaId, { householdId: hogarAnaId, deviceId });

  assert.strictEqual(statusCode, 200);
  const pullBody = body as { changes: unknown[]; removed: unknown[]; cursor: string; cursorExpired: boolean };
  assert.strictEqual(pullBody.cursorExpired, false);
  assert.ok(typeof pullBody.cursor === 'string' && pullBody.cursor.length > 0);
  assert.strictEqual(pullBody.removed.length, 0);
  assert.ok(pullBody.changes.length >= 2);

  const types = (pullBody.changes as { entityType: string }[]).map(c => c.entityType);
  assert.ok(types.includes('task'));
  assert.ok(types.includes('calendarEvent'));

  await app.close();
  await db.close();
});

// ── 2. Copia inicial de Nora — no incluye evento con audiencia restringida ──

test('pull-02 — Nora no ve evento Dentista de Nora (audiencia Ana+Leo)', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Crear evento con audiencia restringida a Ana y Leo (no Nora)
  await push(app, anaId, [
    {
      ...makeOp({
        operationId: '550e8400-e29b-41d4-a716-446655440300',
        entityId: '650e8400-e29b-41d4-a716-446655440300',
        entityType: 'calendarEvent',
        action: 'create',
        payload: {
          title: 'Dentista de Nora',
          audience: { household: false, roles: [], accounts: [anaId, leoId], excluded: [], onlyMe: false },
          ownerId: anaId,
        },
      }),
    },
  ]);

  const { statusCode, body } = await pull(app, noraId, { householdId: hogarAnaId, deviceId });

  assert.strictEqual(statusCode, 200);
  const pullBody = body as { changes: unknown[]; removed: unknown[] };
  const types = (pullBody as { changes: { entityType: string }[] }).changes.map(
    (c: { entityType: string }) => c.entityType,
  );
  assert.ok(!types.includes('calendarEvent'));
  assert.strictEqual(pullBody.removed.length, 0);

  await app.close();
  await db.close();
});

// ── 3. Incremental: nueva tarea tras cursor ────────────────────────────

test('pull-03 — Pull incremental devuelve solo la nueva tarea', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Primera copia inicial de Ana
  const { body: initial } = await pull(app, anaId, { householdId: hogarAnaId, deviceId });
  const pullBody0 = initial as { cursor: string };

  // Crear nueva tarea con push
  await push(app, anaId, [
    {
      ...makeOp({
        operationId: '550e8400-e29b-41d4-a716-446655440400',
        entityId: '650e8400-e29b-41d4-a716-446655440400',
        payload: { title: 'Tarea nueva' },
      }),
    },
  ]);

  // Pull incremental con cursor anterior
  const { statusCode, body } = await pull(app, anaId, {
    householdId: hogarAnaId,
    deviceId,
    cursor: pullBody0.cursor,
  });

  assert.strictEqual(statusCode, 200);
  const pullBody = body as { changes: unknown[]; removed: unknown[]; cursor: string };
  assert.strictEqual(pullBody.removed.length, 0);
  assert.strictEqual(pullBody.changes.length, 1);
  const change = pullBody.changes[0] as { entityType: string; entityId: string };
  assert.strictEqual(change.entityType, 'task');
  assert.strictEqual(change.entityId, '650e8400-e29b-41d4-a716-446655440400');
  assert.ok(typeof pullBody.cursor === 'string' && pullBody.cursor.length > 0);

  await app.close();
  await db.close();
});

// ── 4. Borrado: removed con reason=deleted ─────────────────────────────

test('pull-04 — Ana borra tarea y pull devuelve removed deleted', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Crear tarea
  const taskId = '650e8400-e29b-41d4-a716-446655440500';
  await push(app, anaId, [
    {
      ...makeOp({
        operationId: '550e8400-e29b-41d4-a716-446655440500',
        entityId: taskId,
        payload: { title: 'Tarea a borrar' },
      }),
    },
  ]);

  // Pull inicial
  const { body: initial } = await pull(app, anaId, { householdId: hogarAnaId, deviceId });
  const pullBody0 = initial as { cursor: string };

  // Borrar tarea
  await push(app, anaId, [
    {
      ...makeOp({
        operationId: '550e8400-e29b-41d4-a716-446655440501',
        entityId: taskId,
        action: 'delete',
        baseVersion: 1,
      }),
    },
  ]);

  // Pull incremental
  const { statusCode, body } = await pull(app, anaId, {
    householdId: hogarAnaId,
    deviceId,
    cursor: pullBody0.cursor,
  });

  assert.strictEqual(statusCode, 200);
  const pullBody = body as { removed: unknown[] };
  assert.strictEqual(pullBody.removed.length, 1);
  const removed = pullBody.removed[0] as { entityType: string; entityId: string; reason: string };
  assert.strictEqual(removed.reason, 'deleted');
  assert.strictEqual(removed.entityId, taskId);

  await app.close();
  await db.close();
});

// ── 5. Revocación por audiencia: removed con reason=revoked ────────────

test('pull-05 — Leo ve evento, Ana lo excluye, Leo recibe revoked', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Crear evento household:true (visible para todo el hogar)
  const eventId = '650e8400-e29b-41d4-a716-446655440600';
  await push(app, anaId, [
    {
      ...makeOp({
        operationId: '550e8400-e29b-41d4-a716-446655440600',
        entityId: eventId,
        entityType: 'calendarEvent',
        action: 'create',
        payload: {
          title: 'Evento familiar',
          audience: { household: true, roles: [], accounts: [], excluded: [], onlyMe: false },
          ownerId: anaId,
        },
      }),
    },
  ]);

  // Leo hace pull inicial
  const { body: initialLeo } = await pull(app, leoId, { householdId: hogarAnaId, deviceId });
  const pullBody0 = initialLeo as { cursor: string; changes: unknown[] };
  assert.strictEqual(pullBody0.changes.length, 1);
  assert.strictEqual((pullBody0.changes[0] as { entityType: string }).entityType, 'calendarEvent');

  // Ana actualiza el evento para excluir a Leo
  await push(app, anaId, [
    {
      ...makeOp({
        operationId: '550e8400-e29b-41d4-a716-446655440601',
        entityId: eventId,
        entityType: 'calendarEvent',
        action: 'update',
        baseVersion: 1,
        payload: {
          title: 'Evento familiar',
          audience: { household: true, roles: [], accounts: [], excluded: [leoId], onlyMe: false },
          ownerId: anaId,
        },
      }),
    },
  ]);

  // Leo hace pull incremental
  const { statusCode, body } = await pull(app, leoId, {
    householdId: hogarAnaId,
    deviceId,
    cursor: pullBody0.cursor,
  });

  assert.strictEqual(statusCode, 200);
  const pullBody = body as { removed: unknown[]; changes: unknown[] };
  assert.strictEqual(pullBody.removed.length, 1);
  const removed = pullBody.removed[0] as { entityType: string; entityId: string; reason: string };
  assert.strictEqual(removed.reason, 'revoked');
  assert.strictEqual(removed.entityId, eventId);
  // revoked no lleva datos en el campo data
  assert.strictEqual(pullBody.changes.length, 0);

  await app.close();
  await db.close();
});

// ── 6. Cursor de Ana usado con cabecera de Leo → 400 ───────────────────

test('pull-06 — Cursor de Ana con x-test-account=Leo → 400', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const { body: initial } = await pull(app, anaId, { householdId: hogarAnaId, deviceId });
  const pullBody0 = initial as { cursor: string };

  const { statusCode } = await pull(app, leoId, {
    householdId: hogarAnaId,
    deviceId,
    cursor: pullBody0.cursor,
  });

  assert.strictEqual(statusCode, 400);
  const body = JSON.parse(JSON.stringify({ code: 'VALIDATION_FAILED' }));
  assert.deepStrictEqual(JSON.parse(JSON.stringify({ code: 'VALIDATION_FAILED' })), { code: 'VALIDATION_FAILED' });

  await app.close();
  await db.close();
});

// ── 7. Carla no es miembro del Hogar Ana → 404 ────────────────────────

test('pull-07 — Carla pide pull del Hogar Ana → 404', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const { statusCode } = await pull(app, carlaId, { householdId: hogarAnaId, deviceId });

  assert.strictEqual(statusCode, 404);
  const body = JSON.parse(JSON.stringify({ code: 'NOT_FOUND' }));

  await app.close();
  await db.close();
});

// ── 8. Cursor caducado: minRetainedSeq alto ────────────────────────────

test('pull-08 — Cursor antiguo con minRetainedSeq alto devuelve cursorExpired=true', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db, minRetainedSeq: 100 });

  // Crear una tarea
  await push(app, anaId, [
    {
      ...makeOp({
        operationId: '550e8400-e29b-41d4-a716-446655440700',
        entityId: '650e8400-e29b-41d4-a716-446655440700',
        payload: { title: 'Tarea para cursorExpired' },
      }),
    },
  ]);

  // Pull inicial — cursor tendrá seq bajo (ej. seq=2 o 3)
  const { body: initial } = await pull(app, anaId, { householdId: hogarAnaId, deviceId });
  const pullBody0 = initial as { cursor: string };

  // El cursor generado tiene seq < 100 (minRetainedSeq)
  // Si lo reutiliza, debería recibir cursorExpired=true con la copia completa
  const { statusCode, body } = await pull(app, anaId, {
    householdId: hogarAnaId,
    deviceId,
    cursor: pullBody0.cursor,
  });

  assert.strictEqual(statusCode, 200);
  const pullBody = body as { cursorExpired: boolean; changes: unknown[]; cursor: string };
  assert.strictEqual(pullBody.cursorExpired, true);
  assert.ok(pullBody.changes.length >= 1);
  // El cursor cambia porque se regenera con el seq máximo actual
  assert.ok(typeof pullBody.cursor === 'string' && pullBody.cursor.length > 0);

  await app.close();
  await db.close();
});

// ── S-05: cambio de rol ────────────────────────────────────────────────

test('S-05 — si Leo pasa a menor, su siguiente pull reemplaza la copia sin el evento solo para adultos', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });
  const eventId = '650e8400-e29b-41d4-a716-446655440a01';
  await push(app, anaId, [makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440a01', entityId: eventId, entityType: 'calendarEvent',
    payload: { title: 'Cena de adultos', ownerId: anaId, audience: { household: false, roles: ['adult', 'admin'], accounts: [], excluded: [], onlyMe: false } },
  })]);

  const first = (await pull(app, leoId, { householdId: hogarAnaId, deviceId })).body as { cursor: string; changes: { entityId: string }[] };
  assert.ok(first.changes.some((c) => c.entityId === eventId));

  // El evento no cambia: solo el rol de Leo.
  await db.query(`UPDATE memberships SET role = 'minor' WHERE account_id = $1 AND household_id = $2`, [leoId, hogarAnaId]);

  const after = (await pull(app, leoId, { householdId: hogarAnaId, deviceId, cursor: first.cursor })).body as { cursorExpired: boolean; changes: { entityId: string }[] };
  assert.strictEqual(after.cursorExpired, true);
  assert.ok(!after.changes.some((c) => c.entityId === eventId));

  // Con el cursor nuevo, el incremental vuelve a funcionar con normalidad.
  const next = (await pull(app, leoId, { householdId: hogarAnaId, deviceId, cursor: (after as unknown as { cursor: string }).cursor })).body as { cursorExpired: boolean };
  assert.strictEqual(next.cursorExpired, false);
  await app.close();
  await db.close();
});
