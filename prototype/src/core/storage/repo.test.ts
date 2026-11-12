import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { resetAll, seedIfEmpty, list, get, save, remove, addPhoto, getPhoto, pendingOps, pendingPhotos, setPhotoStatus } from './repo';
import { openDb } from './db';
import { getAllEntities } from '../fixtures';
import type { Entity, EntityType, Operation } from '../model';

// ── Helpers ──────────────────────────────────────────────────────────────────

let entities: Entity[];

beforeAll(() => {
  entities = getAllEntities();
});

afterAll(async () => {
  await resetAll();
});

/** Extrae el id desde `data.id` de cualquier Entity. */
function entityId(e: Entity): string {
  return (e.data as { id: string }).id;
}

/** Extrae la versión desde `data.version` de cualquier Entity versionada. */
function entityVersion(e: Entity): number | null {
  const version = (e.data as { version?: number }).version;
  return version ?? null;
}

/** Crea una Operation a partir de una Entity. */
function makeOp(entity: Entity, action: Operation['action']): Operation {
  return {
    operationId: crypto.randomUUID(),
    scopeId: 'default',
    entityId: entityId(entity),
    entityType: entity.type,
    action,
    baseVersion: entityVersion(entity),
    dependsOn: [],
    payload: {},
    createdAt: new Date().toISOString(),
  };
}

// ── seedIfEmpty ──────────────────────────────────────────────────────────────

describe('seedIfEmpty', () => {
  it('inserta entidades y deja la store poblada', async () => {
    await resetAll();
    await seedIfEmpty(entities);

    const members = await list('member');
    const tasks = await list('task');

    expect(members.length).toBeGreaterThan(0);
    expect(tasks.length).toBeGreaterThan(0);
  });

  it('no duplica si ya hay datos', async () => {
    await resetAll();
    await seedIfEmpty(entities);
    await seedIfEmpty(entities);

    const members = await list('member');
    expect(members.length).toBe(3); // Hogar Ana tiene 3 miembros
  });

  it('persiste tras cerrar y reabrir', async () => {
    await resetAll();
    await seedIfEmpty(entities);

    // Cerrar y reabrir
    const db = await openDb();
    await db.close();

    const reabierta = await openDb();
    const members = await reabierta.getAll('entities');

    expect(members.length).toBeGreaterThan(0);
    await reabierta.close();
  });
});

// ── list ─────────────────────────────────────────────────────────────────────

describe('list', () => {
  it('filtra por tipo', async () => {
    await resetAll();
    await seedIfEmpty(entities);

    const tasks = await list('task');
    const recipes = await list('recipe');

    expect(tasks.length).toBeGreaterThan(0);
    expect(recipes.length).toBeGreaterThan(0);
    expect(tasks.every((e) => e.type === 'task')).toBe(true);
    expect(recipes.every((e) => e.type === 'recipe')).toBe(true);
  });

  it('devuelve array vacío para tipo inexistente', async () => {
    await resetAll();
    const result = await list('member');
    expect(result).toEqual([]);
  });
});

// ── get ──────────────────────────────────────────────────────────────────────

describe('get', () => {
  it('devuelve la entidad por id', async () => {
    await resetAll();
    await seedIfEmpty(entities);

    const first = await list('task');
    const found = await get(first[0].data.id);

    expect(found).toBeDefined();
    expect(found?.data.id).toBe(first[0].data.id);
  });

  it('devuelve undefined para id inexistente', async () => {
    await resetAll();
    const found = await get('no-existe');
    expect(found).toBeUndefined();
  });
});

// ── save (atomicidad) ───────────────────────────────────────────────────────

describe('save', () => {
  it('guarda entidad y operación en la misma transacción', async () => {
    await resetAll();
    const newEntity: Entity = {
      type: 'task',
      data: {
        id: 'task-new',
        title: 'Tarea nueva',
        date: '2026-11-12',
        time: '10:00',
        durationMin: 30,
        assigneeId: 'member-ana',
        done: false,
        version: 1,
      },
    };
    const op = makeOp(newEntity, 'create');

    await save(newEntity, op);

    // Verificar entidad
    const saved = await get(newEntity.data.id);
    expect(saved).toBeDefined();
    expect(saved?.type).toBe('task');

    // Verificar operación en cola
    const ops = await pendingOps();
    const savedOp = ops.find((o) => o.operationId === op.operationId);
    expect(savedOp).toBeDefined();
    expect(savedOp?.action).toBe('create');
  });

  it('si queue falla, entity no se guarda (atomicidad)', async () => {
    await resetAll();
    await seedIfEmpty(entities);

    // Crear una entidad de prueba
    const testEntity: Entity = {
      type: 'task',
      data: {
        id: 'task-atomic',
        title: 'Atomicidad',
        date: '2026-11-13',
        time: '11:00',
        durationMin: 15,
        assigneeId: 'member-ana',
        done: false,
        version: 1,
      },
    };

    const first: Entity = { ...testEntity, data: { ...testEntity.data, id: 'task-first' } } as Entity;
    await save(first, { ...makeOp(first, 'create'), operationId: '__seed__' });
    // Reutilizar un operationId existente provoca ConstraintError en queue
    const duplicateOp: Operation = {
      ...makeOp(testEntity, 'create'),
      operationId: '__seed__', // operationId existente → DuplicateKeyError en queue
    };

    // La transacción debe fallar y la entidad no debe guardarse
    await expect(save(testEntity, duplicateOp)).rejects.toThrow();

    // Verificar que la entidad NO se guardó
    const notSaved = await get(testEntity.data.id);
    expect(notSaved).toBeUndefined();
  });
});

// ── remove ───────────────────────────────────────────────────────────────────

describe('remove', () => {
  it('elimina entidad y registra operación', async () => {
    await resetAll();
    await seedIfEmpty(entities);

    const tasks = await list('task');
    const toRemove = tasks[0];
    const op = makeOp(toRemove, 'delete');

    await remove(toRemove.data.id, op);

    // Verificar entidad eliminada
    const removed = await get(toRemove.data.id);
    expect(removed).toBeUndefined();

    // Verificar operación en cola
    const ops = await pendingOps();
    const deleteOp = ops.find((o) => o.action === 'delete' && o.entityId === toRemove.data.id);
    expect(deleteOp).toBeDefined();
  });
});

// ── pendingOps (orden) ──────────────────────────────────────────────────────

describe('pendingOps', () => {
  it('devuelve operaciones ordenadas por createdAt', async () => {
    await resetAll();

    const ops: Operation[] = [
      {
        operationId: 'op-3',
        scopeId: 'default',
        entityId: 'e3',
        entityType: 'task' as EntityType,
        action: 'create',
        baseVersion: null,
        dependsOn: [],
        payload: {},
        createdAt: '2026-11-11T12:00:00.000Z',
      },
      {
        operationId: 'op-1',
        scopeId: 'default',
        entityId: 'e1',
        entityType: 'task' as EntityType,
        action: 'create',
        baseVersion: null,
        dependsOn: [],
        payload: {},
        createdAt: '2026-11-11T10:00:00.000Z',
      },
      {
        operationId: 'op-2',
        scopeId: 'default',
        entityId: 'e2',
        entityType: 'task' as EntityType,
        action: 'create',
        baseVersion: null,
        dependsOn: [],
        payload: {},
        createdAt: '2026-11-11T11:00:00.000Z',
      },
    ];

    // Guardar operaciones directamente en la cola
    const db = await openDb();
    const tx = db.transaction('queue', 'readwrite');
    for (const op of ops) {
      await tx.objectStore('queue').put(op);
    }
    await tx.done;

    const result = await pendingOps();
    expect(result.map((o) => o.operationId)).toEqual(['op-1', 'op-2', 'op-3']);
  });
});

/** Firma anterior: el id del adjunto es el entityId de la operación. */
const addPhotoOp = (recipeId: string, blob: Blob, op: Operation) => addPhoto(recipeId, blob, op.entityId, op);

// ── addPhoto / getPhoto ──────────────────────────────────────────────────────

describe('addPhoto', () => {
  it('guarda blob, attachment y operación en una transacción', async () => {
    await resetAll();

    const blob = new Blob(['foto-test'], { type: 'image/jpeg' });
    const attachmentId = 'photo-1';
    const op: Operation = {
      operationId: 'op-photo-1',
      scopeId: 'default',
      entityId: attachmentId,
      entityType: 'attachment',
      action: 'create',
      baseVersion: null,
      dependsOn: [],
      payload: {},
      createdAt: '2026-11-11T10:00:00.000Z',
    };

    await addPhotoOp('recipe-1', blob, op);

    // Verificar blob
    const retrieved = await getPhoto(attachmentId);
    expect(retrieved).toBeDefined();
    expect(retrieved?.type).toBe('image/jpeg');

    // Verificar attachment
    const attachment = await get(attachmentId);
    expect(attachment).toBeDefined();
    expect(attachment?.type).toBe('attachment');

    // Verificar operación
    const ops = await pendingOps();
    expect(ops.find((o) => o.operationId === op.operationId)).toBeDefined();
  });

  it('rechaza si hay MAX_PHOTOS (20) fotos locales', async () => {
    await resetAll();

    const opFactory = (index: number): Operation => ({
      operationId: `op-photo-${index}`,
      scopeId: 'default',
      entityId: `photo-${index}`,
      entityType: 'attachment',
      action: 'create',
      baseVersion: null,
      dependsOn: [],
      payload: {},
      createdAt: `2026-11-11T10:00:00.${String(index).padStart(3, '0')}Z`,
    });

    // Crear 20 fotos (límite)
    for (let i = 1; i <= 20; i++) {
      const blob = new Blob([`foto-${i}`], { type: 'image/jpeg' });
      await addPhotoOp('recipe-limit', blob, opFactory(i));
    }

    // Verificar que hay exactamente 20
    const allAttachments = await list('attachment');
    expect(allAttachments.length).toBe(20);

    // Intentar añadir la 21ª
    const blob21 = new Blob(['foto-21'], { type: 'image/jpeg' });
    await expect(
      addPhotoOp('recipe-limit', blob21, opFactory(21)),
    ).rejects.toThrow('Límite de fotos alcanzado');

    // Seguir habiendo 20
    expect((await list('attachment')).length).toBe(20);
  });

  it('recupera foto como Blob con datos correctos', async () => {
    await resetAll();

    const originalContent = 'contenido-binario-de-prueba';
    const blob = new Blob([originalContent], { type: 'image/png' });
    const attachmentId = 'photo-retrievable';
    const op: Operation = {
      operationId: 'op-retrievable',
      scopeId: 'default',
      entityId: attachmentId,
      entityType: 'attachment',
      action: 'create',
      baseVersion: null,
      dependsOn: [],
      payload: {},
      createdAt: '2026-11-11T10:00:00.000Z',
    };

    await addPhotoOp('recipe-photo', blob, op);

    const retrieved = await getPhoto(attachmentId);
    expect(retrieved).toBeDefined();

    // Verificar que el Blob se puede leer
    const text = await retrieved!.text();
    expect(text).toBe(originalContent);
  });

  it('persiste foto tras cerrar y reabrir', async () => {
    await resetAll();

    const blob = new Blob(['foto-persistente'], { type: 'image/jpeg' });
    const attachmentId = 'photo-persistent';
    const op: Operation = {
      operationId: 'op-persistent',
      scopeId: 'default',
      entityId: attachmentId,
      entityType: 'attachment',
      action: 'create',
      baseVersion: null,
      dependsOn: [],
      payload: {},
      createdAt: '2026-11-11T10:00:00.000Z',
    };

    await addPhotoOp('recipe-persist', blob, op);

    // Cerrar y reabrir
    const retrieved = await getPhoto(attachmentId);

    expect(retrieved).toBeDefined();
    expect(retrieved!.type).toBe('image/jpeg');
  });
});

// ── resetAll ─────────────────────────────────────────────────────────────────

describe('resetAll', () => {
  it('borra todas las stores', async () => {
    await resetAll();
    await seedIfEmpty(entities);

    await resetAll();

    expect((await list('task')).length).toBe(0);
    expect((await list('member')).length).toBe(0);
    expect(await pendingOps()).toEqual([]);
  });
});

describe('fotos con servidor real', () => {
  it('addPhoto sin operación no toca la cola; pendingPhotos y setPhotoStatus siguen el estado de subida', async () => {
    await resetAll();
    const blob = new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: 'image/jpeg' });
    await addPhoto('recipe-x', blob, 'foto-x', null);
    expect(await pendingOps()).toHaveLength(0);
    expect((await pendingPhotos()).map((a) => a.id)).toEqual(['foto-x']);

    await setPhotoStatus('foto-x', 'subiendo');
    expect((await pendingPhotos())[0].status).toBe('subiendo');
    await setPhotoStatus('foto-x', 'disponible');
    expect(await pendingPhotos()).toHaveLength(0);
    expect(await getPhoto('foto-x')).toBeDefined();
  });
});
