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
    body: { deviceId, operations: ops.map((o) => withValidPayload(o, accountId)) },
  });
  return JSON.parse(res.body);
}

// ── TASK-004-S8: mealSuggestion integration tests ──────────────────────

// Helper: create a meal in Hogar Ana
async function seedMeal(db: unknown, app: ReturnType<typeof buildApp>) {
  const mealId = '900e8400-e29b-41d4-a716-446655440001';
  const mealOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440100',
    entityId: mealId,
    entityType: 'meal',
    action: 'create',
    baseVersion: null,
    dependsOn: [],
    payload: { title: 'Lentejas', date: '2026-11-13', slot: 'comida', servings: 4 },
  });
  const body = await push(app, anaId, [mealOp]);
  assert.strictEqual(
    body.results['550e8400-e29b-41d4-a716-446655440100'].status,
    'applied'
  );
  return mealId;
}

// Escenario 1: Nora sugiere macarrones para una comida → applied
test('S8-01 — Nora sugiere → applied', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const mealId = await seedMeal(db, app);

  const suggestOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440201',
    entityId: '650e8400-e29b-41d4-a716-446655440201',
    entityType: 'mealSuggestion',
    action: 'create',
    baseVersion: null,
    dependsOn: [],
    payload: {
      mealId,
      proposedBy: noraId,
      title: 'Macarrones con tomate',
      recipeId: null,
      basedOnVersion: 1,
      status: 'pending',
      reply: null,
    },
  });

  const body = await push(app, noraId, [suggestOp]);
  assert.strictEqual(
    body.results['550e8400-e29b-41d4-a716-446655440201'].status,
    'applied'
  );
  assert.strictEqual(
    body.results['550e8400-e29b-41d4-a716-446655440201'].version,
    1
  );

  // Verificar que la sugerencia se guardó correctamente
  const rows = await db.query(
    `SELECT data FROM entities WHERE id = $1`,
    ['650e8400-e29b-41d4-a716-446655440201']
  ) as { data: Record<string, unknown> }[];
  assert.strictEqual(rows.length, 1);
  assert.strictEqual(rows[0].data.proposedBy, noraId);
  assert.strictEqual(rows[0].data.title, 'Macarrones con tomate');
  assert.strictEqual(rows[0].data.status, 'pending');

  await app.close();
  await db.close();
});

// Escenario 2: Nora intenta crear una sugerencia con proposedBy=Leo → FORBIDDEN
test('S8-02 — Nora crea con proposedBy=Leo → FORBIDDEN', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const mealId = await seedMeal(db, app);

  const suggestOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440301',
    entityId: '650e8400-e29b-41d4-a716-446655440301',
    entityType: 'mealSuggestion',
    action: 'create',
    baseVersion: null,
    dependsOn: [],
    payload: {
      mealId,
      proposedBy: leoId,
      title: 'Paella',
      recipeId: null,
      basedOnVersion: 1,
      status: 'pending',
      reply: null,
    },
  });

  const body = await push(app, noraId, [suggestOp]) as { results: Record<string, { status: string; code?: string }> };
  assert.strictEqual(
    body.results['550e8400-e29b-41d4-a716-446655440301'].status,
    'rejected'
  );
  assert.strictEqual(
    body.results['550e8400-e29b-41d4-a716-446655440301'].code,
    'FORBIDDEN'
  );

  await app.close();
  await db.close();
});

// Escenario 3: Nora intenta aceptar (update) → FORBIDDEN; Leo (adult) acepta → applied
test('S8-03 — Nora acepta → FORBIDDEN; Leo acepta → applied', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const mealId = await seedMeal(db, app);

  // Nora crea su sugerencia
  const createOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440400',
    entityId: '650e8400-e29b-41d4-a716-446655440400',
    entityType: 'mealSuggestion',
    action: 'create',
    baseVersion: null,
    dependsOn: [],
    payload: {
      mealId,
      proposedBy: noraId,
      title: 'Macarrones con tomate',
      recipeId: null,
      basedOnVersion: 1,
      status: 'pending',
      reply: null,
    },
  });
  await push(app, noraId, [createOp]);

  // Nora intenta aceptar (update) → FORBIDDEN
  const acceptByNora = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440401',
    entityId: '650e8400-e29b-41d4-a716-446655440400',
    entityType: 'mealSuggestion',
    action: 'update',
    baseVersion: 1,
    dependsOn: [],
    payload: {
      mealId,
      proposedBy: noraId,
      title: 'Macarrones con tomate',
      recipeId: null,
      basedOnVersion: 1,
      status: 'accepted',
      reply: '¡Qué rico!',
    },
  });
  const bodyNora = await push(app, noraId, [acceptByNora]) as { results: Record<string, { status: string; code?: string }> };
  assert.strictEqual(
    bodyNora.results['550e8400-e29b-41d4-a716-446655440401'].status,
    'rejected'
  );
  assert.strictEqual(
    bodyNora.results['550e8400-e29b-41d4-a716-446655440401'].code,
    'FORBIDDEN'
  );

  // Leo (adult) acepta → applied
  const acceptByLeo = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440402',
    entityId: '650e8400-e29b-41d4-a716-446655440400',
    entityType: 'mealSuggestion',
    action: 'update',
    baseVersion: 1,
    dependsOn: [],
    payload: {
      mealId,
      proposedBy: noraId,
      title: 'Macarrones con tomate',
      recipeId: null,
      basedOnVersion: 1,
      status: 'accepted',
      reply: '¡Qué rico!',
    },
  });
  const bodyLeo = await push(app, leoId, [acceptByLeo]);
  assert.strictEqual(
    bodyLeo.results['550e8400-e29b-41d4-a716-446655440402'].status,
    'applied'
  );
  assert.strictEqual(
    bodyLeo.results['550e8400-e29b-41d4-a716-446655440402'].version,
    2
  );

  // Verificar que quedó aceptada
  const rows = await db.query(
    `SELECT data FROM entities WHERE id = $1`,
    ['650e8400-e29b-41d4-a716-446655440400']
  ) as { data: Record<string, unknown> }[];
  assert.strictEqual(rows.length, 1);
  assert.strictEqual(rows[0].data.status, 'accepted');

  await app.close();
  await db.close();
});

// Escenario 4: Nora retira su sugerencia pendiente → applied; intenta retirar una aceptada → FORBIDDEN
test('S8-04 — Nora retira pendiente → applied; retira aceptada → FORBIDDEN', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const mealId = await seedMeal(db, app);

  // Nora crea su sugerencia
  const createOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440500',
    entityId: '650e8400-e29b-41d4-a716-446655440500',
    entityType: 'mealSuggestion',
    action: 'create',
    baseVersion: null,
    dependsOn: [],
    payload: {
      mealId,
      proposedBy: noraId,
      title: 'Macarrones con tomate',
      recipeId: null,
      basedOnVersion: 1,
      status: 'pending',
      reply: null,
    },
  });
  await push(app, noraId, [createOp]);

  // Nora retira su sugerencia pendiente → applied
  const deleteOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440501',
    entityId: '650e8400-e29b-41d4-a716-446655440500',
    entityType: 'mealSuggestion',
    action: 'delete',
    baseVersion: 1,
    dependsOn: [],
    payload: {},
  });
  const bodyDelete = await push(app, noraId, [deleteOp]);
  assert.strictEqual(
    bodyDelete.results['550e8400-e29b-41d4-a716-446655440501'].status,
    'applied'
  );

  // Verificar que quedó borrada
  const rowsDeleted = await db.query(
    `SELECT deleted FROM entities WHERE id = $1`,
    ['650e8400-e29b-41d4-a716-446655440500']
  ) as { deleted: boolean }[];
  assert.strictEqual(rowsDeleted.length, 1);
  assert.strictEqual(rowsDeleted[0].deleted, true);

  // Ahora crear otra sugerencia y aceptarla
  const createOp2 = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440510',
    entityId: '650e8400-e29b-41d4-a716-446655440510',
    entityType: 'mealSuggestion',
    action: 'create',
    baseVersion: null,
    dependsOn: [],
    payload: {
      mealId,
      proposedBy: noraId,
      title: 'Arroz con leche',
      recipeId: null,
      basedOnVersion: 1,
      status: 'pending',
      reply: null,
    },
  });
  await push(app, noraId, [createOp2]);

  // Leo acepta la segunda sugerencia
  const acceptOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440511',
    entityId: '650e8400-e29b-41d4-a716-446655440510',
    entityType: 'mealSuggestion',
    action: 'update',
    baseVersion: 1,
    dependsOn: [],
    payload: {
      mealId,
      proposedBy: noraId,
      title: 'Arroz con leche',
      recipeId: null,
      basedOnVersion: 1,
      status: 'accepted',
      reply: 'Perfecto',
    },
  });
  await push(app, leoId, [acceptOp]);

  // Nora intenta retirar la sugerencia aceptada → FORBIDDEN
  const deleteOp2 = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440512',
    entityId: '650e8400-e29b-41d4-a716-446655440510',
    entityType: 'mealSuggestion',
    action: 'delete',
    baseVersion: 2,
    dependsOn: [],
    payload: {},
  });
  const bodyDelete2 = await push(app, noraId, [deleteOp2]) as { results: Record<string, { status: string; code?: string }> };
  assert.strictEqual(
    bodyDelete2.results['550e8400-e29b-41d4-a716-446655440512'].status,
    'rejected'
  );
  assert.strictEqual(
    bodyDelete2.results['550e8400-e29b-41d4-a716-446655440512'].code,
    'FORBIDDEN'
  );

  await app.close();
  await db.close();
});

// Escenario 5: Sugerencia para comida inexistente → VALIDATION_FAILED; status inválido → VALIDATION_FAILED
test('S8-05 — Comida inexistente → VALIDATION_FAILED; status inválido (Leo, con permiso) → VALIDATION_FAILED', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Sugerencia para una comida que no existe → VALIDATION_FAILED
  const fakeMealId = '00000000-0000-0000-0000-000000000099';
  const suggestFake = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440601',
    entityId: '650e8400-e29b-41d4-a716-446655440601',
    entityType: 'mealSuggestion',
    action: 'create',
    baseVersion: null,
    dependsOn: [],
    payload: {
      mealId: fakeMealId,
      proposedBy: noraId,
      title: 'Comida fantasma',
      recipeId: null,
      basedOnVersion: 1,
      status: 'pending',
      reply: null,
    },
  });
  const bodyFake = await push(app, noraId, [suggestFake]) as { results: Record<string, { status: string; code?: string }> };
  assert.strictEqual(
    bodyFake.results['550e8400-e29b-41d4-a716-446655440601'].status,
    'rejected'
  );
  assert.strictEqual(
    bodyFake.results['550e8400-e29b-41d4-a716-446655440601'].code,
    'VALIDATION_FAILED'
  );

  // Primero crear una comida real para el segundo sub-test
  const mealId = await seedMeal(db, app);

  // Estado inválido: solo llega a validarse en una actualización de quien puede moderar.
  const okCreate = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440602',
    entityId: '650e8400-e29b-41d4-a716-446655440602',
    entityType: 'mealSuggestion',
    payload: { mealId, proposedBy: noraId, title: 'Sopa', recipeId: null, basedOnVersion: 1, status: 'pending', reply: null },
  });
  await push(app, noraId, [okCreate]);
  const badUpdate = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440603',
    entityId: '650e8400-e29b-41d4-a716-446655440602',
    entityType: 'mealSuggestion',
    action: 'update',
    baseVersion: 1,
    payload: { mealId, proposedBy: noraId, title: 'Sopa', recipeId: null, basedOnVersion: 1, status: 'maybe', reply: null },
  });
  const bodyBad = await push(app, leoId, [badUpdate]) as { results: Record<string, { status: string; code?: string }> };
  assert.strictEqual(bodyBad.results['550e8400-e29b-41d4-a716-446655440603'].code, 'VALIDATION_FAILED');

  await app.close();
  await db.close();
});

// Escenario 6: Leo y Nora reciben la sugerencia en GET /sync/pull
test('S8-06 — Pull: Leo y Nora reciben sugerencia', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const mealId = await seedMeal(db, app);

  // Nora crea su sugerencia
  const suggestOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440700',
    entityId: '650e8400-e29b-41d4-a716-446655440700',
    entityType: 'mealSuggestion',
    action: 'create',
    baseVersion: null,
    dependsOn: [],
    payload: {
      mealId,
      proposedBy: noraId,
      title: 'Macarrones con tomate',
      recipeId: null,
      basedOnVersion: 1,
      status: 'pending',
      reply: null,
    },
  });
  await push(app, noraId, [suggestOp]);

  // Leo hace pull del hogar de Ana → debería recibir la sugerencia
  const pullLeo = await app.inject({
    method: 'GET',
    url: `/sync/pull?householdId=${hogarAnaId}&deviceId=dev-001`,
    headers: { 'x-test-account': leoId },
  });
  assert.strictEqual(pullLeo.statusCode, 200);
  const bodyLeo = JSON.parse(pullLeo.body);
  const suggestion = bodyLeo.changes.find(
    (e: { entityType: string }) => e.entityType === 'mealSuggestion'
  );
  assert.ok(suggestion);
  assert.strictEqual(suggestion.data.proposedBy, noraId);
  assert.strictEqual(suggestion.data.title, 'Macarrones con tomate');
  assert.strictEqual(suggestion.data.status, 'pending');

  // Nora hace pull → también debería recibir su propia sugerencia
  const pullNora = await app.inject({
    method: 'GET',
    url: `/sync/pull?householdId=${hogarAnaId}&deviceId=dev-001`,
    headers: { 'x-test-account': noraId },
  });
  assert.strictEqual(pullNora.statusCode, 200);
  const bodyNora = JSON.parse(pullNora.body);
  const suggestionNora = bodyNora.changes.find(
    (e: { entityType: string }) => e.entityType === 'mealSuggestion'
  );
  assert.ok(suggestionNora);
  assert.strictEqual(suggestionNora.data.title, 'Macarrones con tomate');

  await app.close();
  await db.close();
});

// Revisión: una sugerencia nace pendiente; crearla ya aceptada saltaría la moderación.
test('S8-07 — Nora crea una sugerencia ya aceptada o con respuesta → FORBIDDEN', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });
  const mealId = await seedMeal(db, app);
  const base = { mealId, proposedBy: noraId, title: 'Pizza', recipeId: null, basedOnVersion: 1 };
  const body = await push(app, noraId, [
    makeOp({ operationId: '550e8400-e29b-41d4-a716-446655440701', entityId: '650e8400-e29b-41d4-a716-446655440701', entityType: 'mealSuggestion', payload: { ...base, status: 'accepted', reply: null } }),
    makeOp({ operationId: '550e8400-e29b-41d4-a716-446655440702', entityId: '650e8400-e29b-41d4-a716-446655440702', entityType: 'mealSuggestion', payload: { ...base, status: 'pending', reply: 'Aprobado por mí' } }),
  ]);
  assert.strictEqual(body.results['550e8400-e29b-41d4-a716-446655440701'].code, 'FORBIDDEN');
  assert.strictEqual(body.results['550e8400-e29b-41d4-a716-446655440702'].code, 'FORBIDDEN');
  await app.close();
  await db.close();
});
