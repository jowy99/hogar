import { test } from 'node:test';
import { withValidPayload } from './fixtures.ts';
import * as assert from 'node:assert/strict';
import { openDb } from '../src/db.ts';
import { seed } from '../src/seed.ts';
import { buildApp } from '../src/app.ts';
import { stripJpegMetadata } from '../src/attachments/strip.ts';
import { canSee, canWrite } from '../src/access.ts';

const hogarAnaId = '1a1a1a1a-0000-0000-0000-000000000001';
const anaId = 'a1a1a1a1-0000-0000-0000-000000000001';
const leoId = 'e1e1e1e1-0000-0000-0000-000000000003';
const noraId = 'e1e1e1e1-0000-0000-0000-000000000004';
const carlaId = 'c1c1c1c1-0000-0000-0000-000000000005';
const deviceId = 'dev-001';

// ── Helpers ──────────────────────────────────────────────────────────────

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

/** Construye un JPEG mínimo: SOI + APP1 con GPS-FICTICIO + APP0 corto + SOS + datos + EOI. */
function buildTestJpeg(): Buffer {
  const gpsText = Buffer.from('Exif\0\0GPS-FICTICIO');
  // SOI
  const soi = Buffer.from([0xFF, 0xD8]);
  // APP1: FF E1 + length (2 + gpsText.length) + data
  const app1Len = Buffer.alloc(2);
  app1Len.writeUInt16BE(2 + gpsText.length, 0);
  const app1 = Buffer.concat([Buffer.from([0xFF, 0xE1]), app1Len, gpsText]);
  // APP0 (JFIF marker): FF E0 + length 2 + "JFIF\0" + version
  const app0Data = Buffer.from([0x4A, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00]);
  const app0Len = Buffer.alloc(2);
  app0Len.writeUInt16BE(2 + app0Data.length, 0);
  const app0 = Buffer.concat([Buffer.from([0xFF, 0xE0]), app0Len, app0Data]);
  // SOS
  const sos = Buffer.from([0xFF, 0xDA]);
  // Some scan data
  const scanData = Buffer.from([0x00, 0x01, 0x02, 0x03]);
  // EOI
  const eoi = Buffer.from([0xFF, 0xD9]);
  return Buffer.concat([soi, app1, app0, sos, scanData, eoi]);
}

// ── Tests ────────────────────────────────────────────────────────────────

test('attachments-01 — Ana reserva y sube foto; GET devuelve bytes sin GPS-FICTICIO', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  // Crear receta en el hogar de Ana
  const recipeId = '650e8400-e29b-41d4-a716-446655440100';
  await push(app, anaId, [
    {
      ...makeOp({
        operationId: '550e8400-e29b-41d4-a716-446655440100',
        entityId: recipeId,
        entityType: 'recipe',
        action: 'create',
        payload: { name: 'Receta de Ana' },
      }),
    },
  ]);

  const attachmentId = '550e8400-e29b-41d4-a716-446655440200';
  const jpeg = buildTestJpeg();

  // Reservar
  const resReserve = await app.inject({
    method: 'POST',
    url: '/attachments',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { attachmentId, householdId: hogarAnaId, recipeId, mime: 'image/jpeg', size: jpeg.length },
  });
  assert.strictEqual(resReserve.statusCode, 200);
  const reserveBody = JSON.parse(resReserve.body);
  assert.strictEqual(reserveBody.status, 'uploading');

  // Subir
  const resUpload = await app.inject({
    method: 'PUT',
    url: `/attachments/${attachmentId}/content`,
    headers: { 'x-test-account': anaId, 'content-type': 'image/jpeg' },
    body: jpeg,
  });
  assert.strictEqual(resUpload.statusCode, 200);
  const uploadBody = JSON.parse(resUpload.body);
  assert.strictEqual(uploadBody.status, 'available');

  // GET — Ana puede descargar
  const resGet = await app.inject({
    method: 'GET',
    url: `/attachments/${attachmentId}`,
    headers: { 'x-test-account': anaId },
  });
  assert.strictEqual(resGet.statusCode, 200);
  assert.strictEqual(resGet.headers['content-type'], 'image/jpeg');
  const bytes = resGet.rawPayload;

  // Verificar que empieza con SOI
  assert.strictEqual(bytes[0], 0xFF);
  assert.strictEqual(bytes[1], 0xD8);

  // Verificar que NO contiene GPS-FICTICIO
  assert.ok(!bytes.includes('GPS-FICTICIO'));

  await app.close();
  await db.close();
});

test('attachments-02 — Nora puede descargar; Carla → 404', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const recipeId = '650e8400-e29b-41d4-a716-446655440300';
  await push(app, anaId, [
    {
      ...makeOp({
        operationId: '550e8400-e29b-41d4-a716-446655440300',
        entityId: recipeId,
        entityType: 'recipe',
        action: 'create',
        payload: { name: 'Receta de Nora' },
      }),
    },
  ]);

  const attachmentId = '550e8400-e29b-41d4-a716-446655440301';
  const jpeg = buildTestJpeg();

  // Ana reserva y sube
  await app.inject({
    method: 'POST',
    url: '/attachments',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { attachmentId, householdId: hogarAnaId, recipeId, mime: 'image/jpeg', size: jpeg.length },
  });
  await app.inject({
    method: 'PUT',
    url: `/attachments/${attachmentId}/content`,
    headers: { 'x-test-account': anaId, 'content-type': 'image/jpeg' },
    body: jpeg,
  });

  // Nora puede ver (receta visible por household)
  const resNora = await app.inject({
    method: 'GET',
    url: `/attachments/${attachmentId}`,
    headers: { 'x-test-account': noraId },
  });
  assert.strictEqual(resNora.statusCode, 200);

  // Carla no es miembro del hogar Ana → 404
  const resCarla = await app.inject({
    method: 'GET',
    url: `/attachments/${attachmentId}`,
    headers: { 'x-test-account': carlaId },
  });
  assert.strictEqual(resCarla.statusCode, 404);

  await app.close();
  await db.close();
});

test('attachments-03 — Reintento: reservar de nuevo → 200; subir de nuevo → 200', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const recipeId = '650e8400-e29b-41d4-a716-446655440400';
  await push(app, anaId, [
    {
      ...makeOp({
        operationId: '550e8400-e29b-41d4-a716-446655440400',
        entityId: recipeId,
        entityType: 'recipe',
        action: 'create',
        payload: { name: 'Receta para reintento' },
      }),
    },
  ]);

  const attachmentId = '550e8400-e29b-41d4-a716-446655440401';
  const jpeg = buildTestJpeg();

  // Primera reserva
  const res1 = await app.inject({
    method: 'POST',
    url: '/attachments',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { attachmentId, householdId: hogarAnaId, recipeId, mime: 'image/jpeg', size: jpeg.length },
  });
  assert.strictEqual(res1.statusCode, 200);

  // Segunda reserva (idempotente)
  const res2 = await app.inject({
    method: 'POST',
    url: '/attachments',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { attachmentId, householdId: hogarAnaId, recipeId, mime: 'image/jpeg', size: jpeg.length },
  });
  assert.strictEqual(res2.statusCode, 200);
  assert.strictEqual(JSON.parse(res2.body).status, 'uploading');

  // Primera subida
  await app.inject({
    method: 'PUT',
    url: `/attachments/${attachmentId}/content`,
    headers: { 'x-test-account': anaId, 'content-type': 'image/jpeg' },
    body: jpeg,
  });

  // Segunda subida (idempotente)
  const res3 = await app.inject({
    method: 'PUT',
    url: `/attachments/${attachmentId}/content`,
    headers: { 'x-test-account': anaId, 'content-type': 'image/jpeg' },
    body: jpeg,
  });
  assert.strictEqual(res3.statusCode, 200);
  assert.strictEqual(JSON.parse(res3.body).status, 'available');

  await app.close();
  await db.close();
});

test('attachments-04 — Mismo id para otra receta → 409', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const recipeId1 = '650e8400-e29b-41d4-a716-446655440500';
  const recipeId2 = '650e8400-e29b-41d4-a716-446655440501';
  await push(app, anaId, [
    {
      ...makeOp({
        operationId: '550e8400-e29b-41d4-a716-446655440500',
        entityId: recipeId1,
        entityType: 'recipe',
        action: 'create',
        payload: { name: 'Receta 1' },
      }),
    },
    {
      ...makeOp({
        operationId: '550e8400-e29b-41d4-a716-446655440501',
        entityId: recipeId2,
        entityType: 'recipe',
        action: 'create',
        payload: { name: 'Receta 2' },
      }),
    },
  ]);

  const attachmentId = '550e8400-e29b-41d4-a716-446655440502';
  const jpeg = buildTestJpeg();

  // Reservar para receta 1
  await app.inject({
    method: 'POST',
    url: '/attachments',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { attachmentId, householdId: hogarAnaId, recipeId: recipeId1, mime: 'image/jpeg', size: jpeg.length },
  });

  // Intentar reservar mismo id para receta 2 → 409
  const resConflict = await app.inject({
    method: 'POST',
    url: '/attachments',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { attachmentId, householdId: hogarAnaId, recipeId: recipeId2, mime: 'image/jpeg', size: jpeg.length },
  });
  assert.strictEqual(resConflict.statusCode, 409);
  assert.strictEqual(JSON.parse(resConflict.body).code, 'INVALID_OPERATION_REUSE');

  await app.close();
  await db.close();
});

test('attachments-05 — Tamaño reservado de 6 MB → 400; firma PNG con mime jpeg → 400', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const recipeId = '650e8400-e29b-41d4-a716-446655440600';
  await push(app, anaId, [
    {
      ...makeOp({
        operationId: '550e8400-e29b-41d4-a716-446655440600',
        entityId: recipeId,
        entityType: 'recipe',
        action: 'create',
        payload: { name: 'Receta para validación' },
      }),
    },
  ]);

  // Tamaño mayor al máximo (6 MB > 5 MB)
  const resSize = await app.inject({
    method: 'POST',
    url: '/attachments',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { attachmentId: '550e8400-e29b-41d4-a716-446655440601', householdId: hogarAnaId, recipeId, mime: 'image/jpeg', size: 6291456 },
  });
  assert.strictEqual(resSize.statusCode, 400);
  assert.strictEqual(JSON.parse(resSize.body).code, 'VALIDATION_FAILED');

  // PNG header con mime image/jpeg
  const pngSig = Buffer.from([0x89, 0x50, 0x4E, 0x47]);
  const pngHeader = Buffer.concat([pngSig, Buffer.alloc(100)]);

  // Reservar con tamaño correcto
  const resReserve = await app.inject({
    method: 'POST',
    url: '/attachments',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { attachmentId: '550e8400-e29b-41d4-a716-446655440602', householdId: hogarAnaId, recipeId, mime: 'image/jpeg', size: pngHeader.length },
  });
  assert.strictEqual(resReserve.statusCode, 200);

  // Subir PNG header como JPEG → firma inválida
  const resSig = await app.inject({
    method: 'PUT',
    url: '/attachments/550e8400-e29b-41d4-a716-446655440602/content',
    headers: { 'x-test-account': anaId, 'content-type': 'image/jpeg' },
    body: pngHeader,
  });
  assert.strictEqual(resSig.statusCode, 400);
  assert.strictEqual(JSON.parse(resSig.body).code, 'VALIDATION_FAILED');

  await app.close();
  await db.close();
});

test('attachments-06 — Nora intenta reservar foto para receta → 403', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });

  const recipeId = '650e8400-e29b-41d4-a716-446655440700';
  await push(app, anaId, [
    {
      ...makeOp({
        operationId: '550e8400-e29b-41d4-a716-446655440700',
        entityId: recipeId,
        entityType: 'recipe',
        action: 'create',
        payload: { name: 'Receta de Nora' },
      }),
    },
  ]);

  const res = await app.inject({
    method: 'POST',
    url: '/attachments',
    headers: { 'x-test-account': noraId, 'content-type': 'application/json' },
    body: { attachmentId: '550e8400-e29b-41d4-a716-446655440701', householdId: hogarAnaId, recipeId, mime: 'image/jpeg', size: 100 },
  });
  assert.strictEqual(res.statusCode, 403);
  assert.strictEqual(JSON.parse(res.body).code, 'FORBIDDEN');

  await app.close();
  await db.close();
});

test('attachments-07 — stripJpegMetadata: elimina APP1, conserva resto, no toca sin APP1', () => {
  // Construir JPEG con APP1
  const jpeg = buildTestJpeg();

  // Verificar que original contiene GPS-FICTICIO
  assert.ok(jpeg.includes('GPS-FICTICIO'));

  // Aplicar strip
  const stripped = stripJpegMetadata(jpeg);
  assert.ok(stripped);

  // Verificar que NO contiene GPS-FICTICIO
  assert.ok(!stripped.includes('GPS-FICTICIO'));

  // Verificar que empieza y termina con SOI/EOI
  assert.strictEqual(stripped[0], 0xFF);
  assert.strictEqual(stripped[1], 0xD8);
  assert.strictEqual(stripped[stripped.length - 2], 0xFF);
  assert.strictEqual(stripped[stripped.length - 1], 0xD9);

  // Sin APP1 (SOI + APP0 + SOS + datos + EOI): los bytes no cambian.
  const noApp1 = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x04, 0x01, 0x02, 0xFF, 0xDA, 0x00, 0x01, 0xFF, 0xD9]);
  const result = stripJpegMetadata(noApp1);
  assert.deepStrictEqual(result, noApp1);
});

test('attachments-08 — stripJpegMetadata recorre segmentos: no corta FF E1 dentro de otro segmento y rechaza JPEG truncado', () => {
  // APP0 cuyo contenido incluye los bytes FF E1: debe conservarse entero.
  const tricky = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x06, 0xFF, 0xE1, 0x00, 0x02, 0xFF, 0xDA, 0x00, 0xFF, 0xD9]);
  assert.deepStrictEqual(stripJpegMetadata(tricky), tricky);
  // APP1 que declara más bytes de los que hay.
  assert.strictEqual(stripJpegMetadata(Buffer.from([0xFF, 0xD8, 0xFF, 0xE1, 0x00, 0x40, 0x45])), null);
  // No es JPEG.
  assert.strictEqual(stripJpegMetadata(Buffer.from([0x89, 0x50, 0x4E, 0x47])), null);
});

test('attachments-09 — Carla no puede reservar una foto en una receta del Hogar Ana → 404', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db });
  const recipeId = '650e8400-e29b-41d4-a716-446655440900';
  await push(app, anaId, [makeOp({
    operationId: '550e8400-e29b-41d4-a716-446655440900',
    entityId: recipeId, entityType: 'recipe', payload: { name: 'Receta' },
  })]);
  const res = await app.inject({
    method: 'POST',
    url: '/attachments',
    headers: { 'x-test-account': carlaId, 'content-type': 'application/json' },
    body: { attachmentId: '550e8400-e29b-41d4-a716-446655440901', householdId: hogarAnaId, recipeId, mime: 'image/jpeg', size: 100 },
  });
  assert.strictEqual(res.statusCode, 404);
  await app.close();
  await db.close();
});

// ── S-08: límites de uso ───────────────────────────────────────────────

test('S-08 — fotos por receta y espacio del hogar → 413 QUOTA_EXCEEDED; ritmo de sincronización → 429', async () => {
  const db = await openDb();
  await seed(db);
  const app = buildApp({ db, limits: { photosPerRecipe: 2, photoBytesPerHousehold: 3000, pushPerMinute: 3 } });
  const recipeId = '650e8400-e29b-41d4-a716-446655440b01';
  await push(app, anaId, [makeOp({ operationId: '550e8400-e29b-41d4-a716-446655440b01', entityId: recipeId, entityType: 'recipe', payload: { name: 'Receta con fotos' } })]);
  const reserve = (n: number, size: number) => app.inject({
    method: 'POST', url: '/attachments',
    headers: { 'x-test-account': anaId, 'content-type': 'application/json' },
    body: { attachmentId: `750e8400-e29b-41d4-a716-44665544${String(n).padStart(4, '0')}`, householdId: hogarAnaId, recipeId, mime: 'image/jpeg', size },
  });
  assert.strictEqual((await reserve(1, 1000)).statusCode, 200);
  // Más que el espacio libre del hogar.
  const big = await reserve(2, 2500);
  assert.strictEqual(big.statusCode, 413);
  assert.strictEqual(JSON.parse(big.body).code, 'QUOTA_EXCEEDED');
  assert.strictEqual((await reserve(3, 1000)).statusCode, 200);
  // Tercera foto de la misma receta.
  assert.strictEqual((await reserve(4, 10)).statusCode, 413);

  // Ya se han hecho 1 push; el cuarto en el mismo minuto se frena.
  await push(app, anaId, []);
  await push(app, anaId, []);
  const res = await app.inject({ method: 'POST', url: '/sync/push', headers: { 'x-test-account': anaId, 'content-type': 'application/json' }, body: { deviceId, operations: [] } });
  assert.strictEqual(res.statusCode, 429);
  assert.ok(Number(res.headers['retry-after']) > 0);
  await app.close();
  await db.close();
});
