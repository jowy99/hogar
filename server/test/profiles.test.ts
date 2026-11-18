import { test } from 'node:test';
import { withValidPayload } from './fixtures.ts';
import * as assert from 'node:assert/strict';
import { openDb } from '../src/db.ts';
import { seed } from '../src/seed.ts';
import { buildApp } from '../src/app.ts';

const hogarAnaId = '1a1a1a1a-0000-0000-0000-000000000001';
const hogarCarlaId = '1c1c1c1c-0000-0000-0000-000000000002';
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

async function push(app: ReturnType<typeof buildApp>, accountId: string, ops: Record<string, unknown>[]) {
  const res = await app.inject({
    method: 'POST',
    url: '/sync/push',
    headers: { 'x-test-account': accountId, 'content-type': 'application/json' },
    body: { deviceId, operations: ops.map((o) => withValidPayload(o, accountId)) },
  });
  return JSON.parse(res.body);
}

// ── TASK-004-S7: memberProfile integration tests ──────────────────────

// Escenario 1: Nora crea su propio perfil → applied
test('S7-01 — Nora crea su propio perfil → applied', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const profileOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655441001',
    entityId: '650e8400-e29b-41d4-a716-446655441001',
    entityType: 'memberProfile',
    payload: {
      accountId: noraId,
      restrictions: [{ kind: 'allergy', label: 'frutos secos', strict: true }],
      tastes: [{ label: 'macarrones', sentiment: 'likes', confirmed: true }],
      consentAt: '2025-01-15T10:30:00.000Z',
    },
  });

  const body = await push(app, noraId, [profileOp]);
  assert.strictEqual(
    body.results['550e8400-e29b-41d4-a716-446655441001'].status,
    'applied'
  );
  assert.strictEqual(
    body.results['550e8400-e29b-41d4-a716-446655441001'].version,
    1
  );

  // Verificar que el perfil se guardó correctamente
  const rows = await db.query(
    `SELECT data FROM entities WHERE id = $1`,
    ['650e8400-e29b-41d4-a716-446655441001']
  ) as { data: Record<string, unknown> }[];
  assert.strictEqual(rows.length, 1);
  assert.strictEqual(rows[0].data.accountId, noraId);
  assert.strictEqual((rows[0].data.restrictions as { kind: string }[])[0].kind, 'allergy');

  await app.close();
  await db.close();
});

// Escenario 2: Ana (admin) añade alergia al perfil de Nora → applied
test('S7-02 — Ana (admin) añade alergia al perfil de Nora → applied', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Nora crea su perfil primero
  const createOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655442001',
    entityId: '650e8400-e29b-41d4-a716-446655442001',
    entityType: 'memberProfile',
    payload: {
      accountId: noraId,
      restrictions: [{ kind: 'allergy', label: 'frutos secos', strict: true }],
      tastes: [],
      consentAt: '2025-01-15T10:30:00.000Z',
    },
  });
  await push(app, noraId, [createOp]);

  // Ana (admin) actualiza el perfil añadiendo una nueva alergia
  const updateOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655442002',
    entityId: '650e8400-e29b-41d4-a716-446655442001',
    entityType: 'memberProfile',
    action: 'update',
    baseVersion: 1,
    payload: {
      accountId: noraId,
      restrictions: [
        { kind: 'allergy', label: 'frutos secos', strict: true },
        { kind: 'diet', label: 'vegetariano', strict: false },
      ],
      tastes: [],
      consentAt: '2025-01-15T10:30:00.000Z',
    },
  });

  const body = await push(app, anaId, [updateOp]);
  assert.strictEqual(
    body.results['550e8400-e29b-41d4-a716-446655442002'].status,
    'applied'
  );
  assert.strictEqual(
    body.results['550e8400-e29b-41d4-a716-446655442002'].version,
    2
  );

  await app.close();
  await db.close();
});

// Escenario 3: Leo (adult, no admin) intenta editar el de Nora → FORBIDDEN; Leo crea el suyo → applied
test('S7-03 — Leo edita perfil ajeno → FORBIDDEN; Leo crea el suyo → applied', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Nora crea su perfil; Leo (adulto, no admin) intenta editarlo → FORBIDDEN
  await push(app, noraId, [makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655443000',
    entityId: '650e8400-e29b-41d4-a716-446655443001',
    entityType: 'memberProfile',
    payload: { accountId: noraId, restrictions: [], tastes: [], consentAt: null },
  })]);
  const editOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655443001',
    entityId: '650e8400-e29b-41d4-a716-446655443001',
    entityType: 'memberProfile',
    action: 'update',
    baseVersion: 1,
    payload: { accountId: noraId, restrictions: [], tastes: [], consentAt: null },
  });
  const bodyEdit = await push(app, leoId, [editOp]) as { results: Record<string, { status: string; code?: string }> };
  assert.strictEqual(bodyEdit.results['550e8400-e29b-41d4-a716-446655443001'].status, 'rejected');
  assert.strictEqual(bodyEdit.results['550e8400-e29b-41d4-a716-446655443001'].code, 'FORBIDDEN');

  const createLeoOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655443002',
    entityId: '650e8400-e29b-41d4-a716-446655443002',
    entityType: 'memberProfile',
    payload: {
      accountId: leoId,
      restrictions: [],
      tastes: [{ label: 'pizza', sentiment: 'likes', confirmed: true }],
      consentAt: '2025-02-01T12:00:00.000Z',
    },
  });
  const bodyCreate = await push(app, leoId, [createLeoOp]);
  assert.strictEqual(
    bodyCreate.results['550e8400-e29b-41d4-a716-446655443002'].status,
    'applied'
  );


  await app.close();
  await db.close();
});

// Escenario 4: Leo y Nora reciben perfil de Nora en GET /sync/pull; Carla en Hogar Ana → 404
test('S7-04 — Pull: Leo y Nora ven perfil de Nora; Carla en Hogar Ana → 404', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Nora crea su perfil
  const createOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655444001',
    entityId: '650e8400-e29b-41d4-a716-446655444001',
    entityType: 'memberProfile',
    payload: {
      accountId: noraId,
      restrictions: [{ kind: 'allergy', label: 'gluten', strict: true }],
      tastes: [],
      consentAt: '2025-01-15T10:30:00.000Z',
    },
  });
  await push(app, noraId, [createOp]);

  // Leo hace pull del hogar de Ana → debería recibir el perfil de Nora
  const pullLeo = await app.inject({
    method: 'GET',
    url: `/sync/pull?householdId=${hogarAnaId}&deviceId=dev-001`,
    headers: { 'x-test-account': leoId },
  });
  assert.strictEqual(pullLeo.statusCode, 200);
  const bodyLeo = JSON.parse(pullLeo.body);
  const noraProfile = bodyLeo.changes.find(
    (e: { entityType: string }) => e.entityType === 'memberProfile'
  );
  assert.ok(noraProfile);
  assert.strictEqual(noraProfile.data.accountId, noraId);

  // Nora hace pull → también debería recibir su propio perfil
  const pullNora = await app.inject({
    method: 'GET',
    url: `/sync/pull?householdId=${hogarAnaId}&deviceId=dev-001`,
    headers: { 'x-test-account': noraId },
  });
  assert.strictEqual(pullNora.statusCode, 200);
  const bodyNora = JSON.parse(pullNora.body);
  const noraProfile2 = bodyNora.changes.find(
    (e: { entityType: string }) => e.entityType === 'memberProfile'
  );
  assert.ok(noraProfile2);

  // Carla (del Hogar Carla) intenta hacer pull del Hogar Ana → 404 (no es miembro)
  const pullCarla = await app.inject({
    method: 'GET',
    url: `/sync/pull?householdId=${hogarAnaId}&deviceId=dev-001`,
    headers: { 'x-test-account': carlaId },
  });
  assert.strictEqual(pullCarla.statusCode, 404);

  await app.close();
  await db.close();
});

// Escenario 5: Segundo perfil para Nora → VALIDATION_FAILED; perfil para Carla en Hogar Ana → VALIDATION_FAILED
test('S7-05 — Duplicado de accountId → VALIDATION_FAILED; Carla no miembro → VALIDATION_FAILED', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Nora crea su primer perfil
  const createOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655445001',
    entityId: '650e8400-e29b-41d4-a716-446655445001',
    entityType: 'memberProfile',
    payload: {
      accountId: noraId,
      restrictions: [],
      tastes: [],
      consentAt: '2025-01-15T10:30:00.000Z',
    },
  });
  await push(app, noraId, [createOp]);

  // Intentar crear segundo perfil con mismo accountId → VALIDATION_FAILED (unicidad)
  const dupOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655445002',
    entityId: '650e8400-e29b-41d4-a716-446655445002',
    entityType: 'memberProfile',
    payload: {
      accountId: noraId,
      restrictions: [],
      tastes: [],
      consentAt: '2025-02-01T10:30:00.000Z',
    },
  });
  const bodyDup = await push(app, noraId, [dupOp]);
  assert.strictEqual(
    bodyDup.results['550e8400-e29b-41d4-a716-446655445002'].status,
    'rejected'
  );
  assert.strictEqual(
    bodyDup.results['550e8400-e29b-41d4-a716-446655445002'].code,
    'VALIDATION_FAILED'
  );

  // Intentar crear perfil de Carla en Hogar Ana (Carla no es miembro) → VALIDATION_FAILED
  const carlaOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655445003',
    entityId: '650e8400-e29b-41d4-a716-446655445003',
    entityType: 'memberProfile',
    payload: {
      accountId: carlaId,
      restrictions: [],
      tastes: [],
      consentAt: '2025-01-15T10:30:00.000Z',
    },
  });
  const bodyCarla = await push(app, anaId, [carlaOp]);
  assert.strictEqual(
    bodyCarla.results['550e8400-e29b-41d4-a716-446655445003'].status,
    'rejected'
  );
  assert.strictEqual(
    bodyCarla.results['550e8400-e29b-41d4-a716-446655445003'].code,
    'VALIDATION_FAILED'
  );

  await app.close();
  await db.close();
});

// Escenario 6: Ana intenta cambiar accountId en update → VALIDATION_FAILED
test('S7-06 — Cambiar accountId en update → VALIDATION_FAILED', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Nora crea su perfil
  const createOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655446001',
    entityId: '650e8400-e29b-41d4-a716-446655446001',
    entityType: 'memberProfile',
    payload: {
      accountId: noraId,
      restrictions: [],
      tastes: [],
      consentAt: '2025-01-15T10:30:00.000Z',
    },
  });
  await push(app, noraId, [createOp]);

  // Ana intenta actualizar cambiando accountId a leoId → VALIDATION_FAILED
  const changeOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655446002',
    entityId: '650e8400-e29b-41d4-a716-446655446001',
    entityType: 'memberProfile',
    action: 'update',
    baseVersion: 1,
    payload: {
      accountId: leoId, // Intenta cambiar el accountId
      restrictions: [],
      tastes: [],
      consentAt: '2025-01-15T10:30:00.000Z',
    },
  });
  const bodyChange = await push(app, anaId, [changeOp]);
  assert.strictEqual(
    bodyChange.results['550e8400-e29b-41d4-a716-446655446002'].status,
    'rejected'
  );
  assert.strictEqual(
    bodyChange.results['550e8400-e29b-41d4-a716-446655446002'].code,
    'VALIDATION_FAILED'
  );

  // Verificar que el perfil original no cambió
  const rows = await db.query(
    `SELECT data FROM entities WHERE id = $1`,
    ['650e8400-e29b-41d4-a716-446655446001']
  ) as { data: Record<string, unknown> }[];
  assert.strictEqual(rows[0].data.accountId, noraId);

  await app.close();
  await db.close();
});

// Escenario 7: Nora intenta borrar su perfil → FORBIDDEN; Ana borra → applied
test('S7-07 — Nora delete propio → FORBIDDEN; Ana delete → applied', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Nora crea su perfil
  const createOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655447001',
    entityId: '650e8400-e29b-41d4-a716-446655447001',
    entityType: 'memberProfile',
    payload: {
      accountId: noraId,
      restrictions: [],
      tastes: [],
      consentAt: '2025-01-15T10:30:00.000Z',
    },
  });
  await push(app, noraId, [createOp]);

  // Nora intenta borrar su propio perfil → FORBIDDEN (minor no puede delete)
  const delNora = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655447002',
    entityId: '650e8400-e29b-41d4-a716-446655447001',
    entityType: 'memberProfile',
    action: 'delete',
    baseVersion: 1,
  });
  const bodyDelNora = await push(app, noraId, [delNora]);
  assert.strictEqual(
    bodyDelNora.results['550e8400-e29b-41d4-a716-446655447002'].status,
    'rejected'
  );
  assert.strictEqual(
    bodyDelNora.results['550e8400-e29b-41d4-a716-446655447002'].code,
    'FORBIDDEN'
  );

  // Verificar que el perfil sigue existiendo
  const rowsBefore = await db.query(
    `SELECT deleted FROM entities WHERE id = $1`,
    ['650e8400-e29b-41d4-a716-446655447001']
  ) as { deleted: boolean }[];
  assert.strictEqual(rowsBefore[0].deleted, false);

  // Ana (admin) borra el perfil → applied
  const delAna = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655447003',
    entityId: '650e8400-e29b-41d4-a716-446655447001',
    entityType: 'memberProfile',
    action: 'delete',
    baseVersion: 1,
  });
  const bodyDelAna = await push(app, anaId, [delAna]);
  assert.strictEqual(
    bodyDelAna.results['550e8400-e29b-41d4-a716-446655447003'].status,
    'applied'
  );
  assert.strictEqual(
    bodyDelAna.results['550e8400-e29b-41d4-a716-446655447003'].version,
    2
  );

  // Verificar que el perfil está marcado como borrado
  const rowsAfter = await db.query(
    `SELECT deleted FROM entities WHERE id = $1`,
    ['650e8400-e29b-41d4-a716-446655447001']
  ) as { deleted: boolean }[];
  assert.strictEqual(rowsAfter[0].deleted, true);

  await app.close();
  await db.close();
});

// Escenario 8: Payload con kind: "medical" → VALIDATION_FAILED
test('S7-08 — kind: "medical" → VALIDATION_FAILED', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Intentar crear perfil con restriction kind "medical" (no válido)
  const medicalOp = makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655448001',
    entityId: '650e8400-e29b-41d4-a716-446655448001',
    entityType: 'memberProfile',
    payload: {
      accountId: noraId,
      restrictions: [{ kind: 'medical', label: 'diabetes', strict: true }],
      tastes: [],
      consentAt: '2025-01-15T10:30:00.000Z',
    },
  });
  const bodyMedical = await push(app, noraId, [medicalOp]);
  assert.strictEqual(
    bodyMedical.results['550e8400-e29b-41d4-a716-446655448001'].status,
    'rejected'
  );
  assert.strictEqual(
    bodyMedical.results['550e8400-e29b-41d4-a716-446655448001'].code,
    'VALIDATION_FAILED'
  );

  await app.close();
  await db.close();
});
