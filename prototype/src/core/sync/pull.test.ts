import { beforeEach, describe, expect, test, vi } from 'vitest';
import 'fake-indexeddb/auto';
import { openDb } from '../storage/db';
import { resetAll } from '../storage/repo';
import { pullNow, isCopyExpired } from './pull';
import { applyPull, getCursor, getLastVerifiedAt } from '../storage/pullStore';
import type { SyncAdapter } from './adapter';
import type { PullResponse } from './types';
import { SyncHttpError } from './httpAdapter';

beforeEach(() => resetAll());

function makeAdapter(pullFn?: (householdId: string, deviceId: string, cursor: string | null) => Promise<PullResponse>): SyncAdapter {
  return {
    push: vi.fn(),
    pull: vi.fn(pullFn),
  };
}

// ── 1. Copia inicial ────────────────────────────────────────────────────────

test('copia inicial: guarda cambios, borra removidos, no borra member ni attachment', async () => {
  // Sembrar entidades locales que applyPull no debe tocar
  const dbSeed = await openDb();
  await dbSeed.put('entities', { type: 'member', data: { id: 'member-1', name: 'Ana' } });
  await dbSeed.put('entities', { type: 'attachment', data: { id: 'attachment-1', name: 'foto.jpg' } });
  await dbSeed.close();

  await applyPull('hogar-1', {
    changes: [
      { entityType: 'task', entityId: 'task-1', version: 2, data: { title: 'Tarea actualizada' } },
      { entityType: 'recipe', entityId: 'recipe-1', version: 1, data: { name: 'Receta nueva' } },
    ],
    removed: [{ entityType: 'task', entityId: 'task-old', reason: 'deleted' }],
    cursor: 'cursor-abc',
    cursorExpired: false,
  }, false, '2026-11-11T12:00:00.000Z');

  const adapter = makeAdapter(async () => ({
    changes: [
      { entityType: 'task', entityId: 'task-1', version: 2, data: { title: 'Tarea actualizada' } },
      { entityType: 'recipe', entityId: 'recipe-1', version: 1, data: { name: 'Receta nueva' } },
    ],
    removed: [{ entityType: 'task', entityId: 'task-old', reason: 'deleted' }],
    cursor: 'cursor-abc',
    cursorExpired: false,
  }));

  const result = await pullNow(adapter, 'device-1', 'hogar-1', '2026-11-11T12:00:00.000Z');
  expect(result).toBe('ok');

  // Verificar: task-1 guardado con version
  const db2 = await openDb();
  const task = await db2.get('entities', 'task-1');
  expect(task).toEqual({ type: 'task', data: { title: 'Tarea actualizada', id: 'task-1', version: 2 } });

  // recipe-1 guardado
  const recipe = await db2.get('entities', 'recipe-1');
  expect(recipe).toEqual({ type: 'recipe', data: { name: 'Receta nueva', id: 'recipe-1', version: 1 } });

  // task-old borrado
  const taskOld = await db2.get('entities', 'task-old');
  expect(taskOld).toBeUndefined();

  // member y attachment no tocados
  const member = await db2.get('entities', 'member-1');
  expect(member).toEqual({ type: 'member', data: { id: 'member-1', name: 'Ana' } });

  const attachment = await db2.get('entities', 'attachment-1');
  expect(attachment).toEqual({ type: 'attachment', data: { id: 'attachment-1', name: 'foto.jpg' } });

  // cursor y last-verified-at guardados
  const cursor = await getCursor('hogar-1');
  expect(cursor).toBe('cursor-abc');
  const verified = await getLastVerifiedAt();
  expect(verified).toBe('2026-11-11T12:00:00.000Z');

  await db2.close();
});

// ── 2. Incremental con cursor ───────────────────────────────────────────────

test('incremental con cursor: llama a pull con cursor, borrado por removed', async () => {
  await applyPull('hogar-1', {
    changes: [{ entityType: 'task', entityId: 'task-1', version: 1, data: { title: 'Inicial' } }],
    removed: [],
    cursor: 'cursor-inicial',
    cursorExpired: false,
  }, false, '2026-11-10T12:00:00.000Z');

  const pullMock = vi.fn().mockResolvedValue({
    changes: [
      { entityType: 'task', entityId: 'task-1', version: 2, data: { title: 'Actualizada' } },
    ],
    removed: [
      { entityType: 'task', entityId: 'task-removed', reason: 'deleted' },
      { entityType: 'meal', entityId: 'meal-revoked', reason: 'revoked' },
    ],
    cursor: 'cursor-incremental',
    cursorExpired: false,
  });

  const adapter = makeAdapter(pullMock);
  await pullNow(adapter, 'device-1', 'hogar-1', '2026-11-11T12:00:00.000Z');

  // pull llamado con cursor guardado
  expect(pullMock).toHaveBeenCalledWith('hogar-1', 'device-1', 'cursor-inicial');

  const db2 = await openDb();
  const task = await db2.get('entities', 'task-1');
  expect(task).toEqual({ type: 'task', data: { title: 'Actualizada', id: 'task-1', version: 2 } });

  const taskRemoved = await db2.get('entities', 'task-removed');
  expect(taskRemoved).toBeUndefined();

  const mealRevoked = await db2.get('entities', 'meal-revoked');
  expect(mealRevoked).toBeUndefined();

  await db2.close();
});

// ── 3. Entidad con operación pendiente protegida ────────────────────────────

test('entidad con operación pendiente no se sobrescribe ni se borra', async () => {
  await applyPull('hogar-1', {
    changes: [{ entityType: 'task', entityId: 'task-1', version: 1, data: { title: 'Inicial' } }],
    removed: [],
    cursor: 'cursor-1',
    cursorExpired: false,
  }, false, '2026-11-10T12:00:00.000Z');

  // Registrar operación pendiente para task-1
  const db2 = await openDb();
  const tx = db2.transaction(['entities', 'queue'], 'readwrite');
  tx.done.catch(() => undefined);
  await tx.objectStore('queue').add({ operationId: 'op-1', entityId: 'task-1', createdAt: '2026-11-11T00:00:00.000Z' });
  await tx.done;
  await db2.close();

  const pullMock = vi.fn().mockResolvedValue({
    changes: [{ entityType: 'task', entityId: 'task-1', version: 5, data: { title: 'Remota' } }],
    removed: [{ entityType: 'task', entityId: 'task-1', reason: 'deleted' }],
    cursor: 'cursor-2',
    cursorExpired: false,
  });

  const adapter = makeAdapter(pullMock);
  await pullNow(adapter, 'device-1', 'hogar-1', '2026-11-11T12:00:00.000Z');

  const db3 = await openDb();
  const task = await db3.get('entities', 'task-1');
  expect(task).toEqual({ type: 'task', data: { title: 'Inicial', id: 'task-1', version: 1 } });

  const ops = await db3.getAll('queue');
  expect(ops.length).toBe(1);
  expect(ops[0].entityId).toBe('task-1');

  await db3.close();
});

// ── 4. cursorExpired: sustituye la copia ────────────────────────────────────

test('cursorExpired: sustituye todas las entidades de servidor', async () => {
  await applyPull('hogar-1', {
    changes: [{ entityType: 'task', entityId: 'task-1', version: 1, data: { title: 'Inicial' } }],
    removed: [],
    cursor: 'cursor-1',
    cursorExpired: false,
  }, false, '2026-11-10T12:00:00.000Z');

  // Registrar operación pendiente para task-1 (debe conservarse)
  const db2 = await openDb();
  const tx = db2.transaction(['entities', 'queue'], 'readwrite');
  tx.done.catch(() => undefined);
  await tx.objectStore('queue').add({ operationId: 'op-1', entityId: 'task-1', createdAt: '2026-11-11T00:00:00.000Z' });
  await tx.done;
  await db2.close();

  const pullMock = vi.fn().mockResolvedValue({
    changes: [{ entityType: 'recipe', entityId: 'recipe-new', version: 1, data: { name: 'Nueva' } }],
    removed: [],
    cursor: 'cursor-expired',
    cursorExpired: true,
  });

  const adapter = makeAdapter(pullMock);
  await pullNow(adapter, 'device-1', 'hogar-1', '2026-11-11T12:00:00.000Z');

  const db3 = await openDb();

  // task-1 borrado (no está en cambios) pero protegido por queue → conservado
  const task = await db3.get('entities', 'task-1');
  expect(task).toEqual({ type: 'task', data: { title: 'Inicial', id: 'task-1', version: 1 } });

  // recipe-new guardado
  const recipe = await db3.get('entities', 'recipe-new');
  expect(recipe).toEqual({ type: 'recipe', data: { name: 'Nueva', id: 'recipe-new', version: 1 } });

  // cola conservada
  const ops = await db3.getAll('queue');
  expect(ops.length).toBe(1);

  await db3.close();
});

// ── 5. 404 → revoked ────────────────────────────────────────────────────────

test('404 → revoked: purge completo', async () => {
  await applyPull('hogar-1', {
    changes: [{ entityType: 'task', entityId: 'task-1', version: 1, data: { title: 'Tarea' } }],
    removed: [],
    cursor: 'cursor-old',
    cursorExpired: false,
  }, false, '2026-11-10T12:00:00.000Z');

  // Guardar datos adicionales
  const db2 = await openDb();
  await db2.put('blobs', { id: 'blob-1', data: new ArrayBuffer(8), mime: 'image/jpeg' });
  await db2.put('meta', { key: 'conflict:task-1', currentVersion: 1 });
  await db2.close();

  const pullMock = vi.fn().mockRejectedValue(new SyncHttpError(404, 'access_revoked'));
  const adapter = makeAdapter(pullMock);

  const result = await pullNow(adapter, 'device-1', 'hogar-1', '2026-11-11T12:00:00.000Z');
  expect(result).toBe('revoked');

  const db3 = await openDb();

  // Entidades de servidor y attachment borradas
  const entities = await db3.getAll('entities');
  expect(entities.every((e) => !['task', 'recipe', 'meal', 'shoppingItem', 'calendarEvent', 'memberProfile', 'attachment'].includes(e.type))).toBe(true);

  // Blobs vacíos
  expect(await db3.count('blobs')).toBe(0);

  // Cola vacía
  expect(await db3.count('queue')).toBe(0);

  // Conflict y cursor borrados
  const meta = await db3.getAll('meta');
  expect(meta.every((m) => !m.key.startsWith('conflict:') && !m.key.startsWith('pull-cursor:') && m.key !== 'last-verified-at')).toBe(true);

  await db3.close();
});

// ── 6. Error de red → offline ───────────────────────────────────────────────

test('error de red → offline: nada cambia', async () => {
  await applyPull('hogar-1', {
    changes: [{ entityType: 'task', entityId: 'task-1', version: 1, data: { title: 'Tarea' } }],
    removed: [],
    cursor: 'cursor-old',
    cursorExpired: false,
  }, false, '2026-11-10T12:00:00.000Z');

  const pullMock = vi.fn().mockRejectedValue(new Error('Network error'));
  const adapter = makeAdapter(pullMock);

  const result = await pullNow(adapter, 'device-1', 'hogar-1', '2026-11-11T12:00:00.000Z');
  expect(result).toBe('offline');

  const db2 = await openDb();
  const task = await db2.get('entities', 'task-1');
  expect(task).toEqual({ type: 'task', data: { title: 'Tarea', id: 'task-1', version: 1 } });

  await db2.close();
});

// ── 7. isCopyExpired ────────────────────────────────────────────────────────

test('acceso retirado (revoked): borra la entidad aunque tenga cambios locales y descarta esos cambios', async () => {
  const db = await openDb();
  await db.put('entities', { type: 'calendarEvent', data: { id: 'ev-1', title: 'Dentista', version: 1 } });
  await db.put('entities', { type: 'task', data: { id: 'task-1', title: 'Mía', version: 1 } });
  await db.put('queue', { operationId: 'op-ev', entityId: 'ev-1', createdAt: '2026-11-11T00:00:00.000Z' });
  await db.put('queue', { operationId: 'op-task', entityId: 'task-1', createdAt: '2026-11-11T00:00:01.000Z' });
  db.close();

  await applyPull('hogar-1', {
    changes: [],
    removed: [{ entityType: 'calendarEvent', entityId: 'ev-1', reason: 'revoked' }],
    cursor: 'c-2',
    cursorExpired: false,
  }, false, '2026-11-11T12:00:00.000Z');

  const db2 = await openDb();
  expect(await db2.get('entities', 'ev-1')).toBeUndefined();
  expect((await db2.getAll('queue')).map((o: { operationId: string }) => o.operationId)).toEqual(['op-task']);
  expect(await db2.get('entities', 'task-1')).toBeDefined();
  db2.close();
});

describe('isCopyExpired', () => {
  test('null → false', () => {
    expect(isCopyExpired(null, new Date('2026-11-11T12:00:00.000Z'))).toBe(false);
  });

  test('hace 29 días → false', () => {
    const now = new Date('2026-11-11T12:00:00.000Z');
    const old = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000);
    expect(isCopyExpired(old.toISOString(), now)).toBe(false);
  });

  test('hace 31 días → true', () => {
    const now = new Date('2026-11-11T12:00:00.000Z');
    const old = new Date(now.getTime() - 31 * 24 * 60 * 60 * 1000);
    expect(isCopyExpired(old.toISOString(), now)).toBe(true);
  });
});
