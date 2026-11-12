import { describe, it, expect, beforeEach } from 'vitest';
import { openDB } from 'idb';
import { openDb } from './db';
import { HOGAR_ANA_ID, isUuid, legacyToUuid, MEMBER_IDS } from '../ids';

/** Crea a mano la base tal como la dejaba la versión 1 de la app. */
async function seedV1(): Promise<void> {
  const db = await openDB('organizador', 1, {
    upgrade(db) {
      const e = db.createObjectStore('entities', { keyPath: 'data.id' });
      e.createIndex('type', 'type', { unique: false });
      e.createIndex('recipeId', 'data.recipeId', { unique: false });
      db.createObjectStore('queue', { keyPath: 'operationId' }).createIndex('createdAt', 'createdAt', { unique: false });
      db.createObjectStore('blobs', { keyPath: 'id' });
      db.createObjectStore('meta', { keyPath: 'key' });
    },
  });
  const task = { id: 'task-lunes-1', title: 'Fregar', assigneeId: 'member-ana', version: 2 };
  await db.put('entities', { type: 'task', data: task });
  await db.put('entities', { type: 'recipe', data: { id: 'recipe-paella', title: 'Paella', version: 1 } });
  await db.put('entities', { type: 'calendarEvent', data: { id: 'event-dentista', title: 'Dentista', audience: ['member-ana', 'member-leo'], version: 1 } });
  await db.put('entities', { type: 'attachment', data: { id: 'photo-1', recipeId: 'recipe-paella', mime: 'image/jpeg', size: 3, status: 'local' } });
  await db.put('blobs', { id: 'photo-1', blob: new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' }) });
  await db.put('queue', {
    operationId: '11111111-1111-4111-8111-111111111111', scopeId: 'hogar-ana', entityId: 'task-lunes-1', entityType: 'task',
    action: 'update', baseVersion: 1, dependsOn: [], payload: task, createdAt: '2026-11-11T10:00:00.000Z',
  });
  await db.put('meta', {
    key: 'conflict:22222222-2222-4222-8222-222222222222',
    operation: { operationId: '22222222-2222-4222-8222-222222222222', scopeId: 'hogar-ana', entityId: 'recipe-paella' },
    current: { version: 3, data: { id: 'recipe-paella', title: 'Paella', version: 3 } },
  });
  await db.put('meta', { key: 'organizador-device-id', value: 'dev-1' });
  db.close();
}

describe('migración v1 → v2 (UUID)', () => {
  beforeEach(async () => {
    await new Promise<void>((resolve) => {
      const r = indexedDB.deleteDatabase('organizador');
      r.onsuccess = r.onerror = r.onblocked = () => resolve();
    });
  });

  it('pasa ids a UUID, conserva referencias, fotos, cola y conflictos', async () => {
    await seedV1();
    const db = await openDb();

    const taskId = legacyToUuid('task-lunes-1');
    const recipeId = legacyToUuid('recipe-paella');
    const photoId = legacyToUuid('photo-1');

    const entities = (await db.getAll('entities')) as { type: string; data: Record<string, unknown> }[];
    expect(entities).toHaveLength(4);
    const event = entities.find((e) => e.type === 'calendarEvent')!;
    expect(event.data).toMatchObject({
      ownerId: MEMBER_IDS['member-ana'],
      audience: { household: false, roles: [], accounts: [MEMBER_IDS['member-leo']], excluded: [], onlyMe: false },
    });
    expect(entities.every((e) => isUuid(e.data.id as string))).toBe(true);
    const task = entities.find((e) => e.type === 'task')!;
    expect(task.data).toMatchObject({ id: taskId, title: 'Fregar', assigneeId: MEMBER_IDS['member-ana'], version: 2 });
    expect(entities.find((e) => e.type === 'attachment')!.data.recipeId).toBe(recipeId);

    const blob = (await db.get('blobs', photoId)) as { id: string; blob: Blob };
    expect(blob.blob).toBeInstanceOf(Blob);
    expect(blob.blob.size).toBe(3);
    expect(await db.get('blobs', 'photo-1')).toBeUndefined();

    const ops = (await db.getAll('queue')) as { operationId: string; scopeId: string; entityId: string; payload: { id: string } }[];
    expect(ops).toHaveLength(1);
    expect(ops[0]).toMatchObject({ operationId: '11111111-1111-4111-8111-111111111111', scopeId: HOGAR_ANA_ID, entityId: taskId });
    expect(ops[0].payload.id).toBe(taskId);

    const conflict = (await db.get('meta', 'conflict:22222222-2222-4222-8222-222222222222')) as {
      operation: { entityId: string; scopeId: string }; current: { data: { id: string } };
    };
    expect(conflict.operation).toMatchObject({ entityId: recipeId, scopeId: HOGAR_ANA_ID });
    expect(conflict.current.data.id).toBe(recipeId);
    expect(await db.get('meta', 'organizador-device-id')).toEqual({ key: 'organizador-device-id', value: 'dev-1' });
    db.close();
  });

  it('una base nueva se crea directamente en v2', async () => {
    const db = await openDb();
    expect(db.version).toBe(3);
    expect([...db.objectStoreNames].sort()).toEqual(['blobs', 'entities', 'meta', 'queue']);
    db.close();
  });
});
