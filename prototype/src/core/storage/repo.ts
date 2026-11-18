import type { Attachment, Entity, EntityType, Operation } from '../model';
import { openDb } from './db';

// ── Entidades ────────────────────────────────────────────────────────────────

/** Inserta todos los datos ficticios si la store está vacía. */
export async function seedIfEmpty(entities: Entity[]): Promise<void> {
  const db = await openDb();
  const tx = db.transaction('entities', 'readwrite');
  tx.done.catch(() => undefined);
  const store = tx.objectStore('entities');
  const count = await store.count();

  if (count === 0) {
    for (const entity of entities) {
      await store.put(entity);
    }
  }

  await tx.done;
}

/** Lista entidades filtradas por tipo. */
export async function list(type: EntityType): Promise<Entity[]> {
  const db = await openDb();
  const tx = db.transaction('entities', 'readonly');
  const store = tx.objectStore('entities');
  const index = store.index('type');
  const results = await index.getAll(type);
  await tx.done;
  return results;
}

/** Obtiene una entidad por id. */
export async function get(id: string): Promise<Entity | undefined> {
  const db = await openDb();
  const tx = db.transaction('entities', 'readonly');
  const store = tx.objectStore('entities');
  const result = await store.get(id);
  await tx.done;
  return result;
}

// ── Operaciones atómicas ────────────────────────────────────────────────────

/**
 * Guarda una entidad y su operación en una sola transacción.
 * Si la escritura en `queue` falla, la de `entities` también se revierte.
 */
export async function save(
  entity: Entity,
  op: Operation,
): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(['entities', 'queue'], 'readwrite');
  tx.done.catch(() => undefined);
  const entityStore = tx.objectStore('entities');
  const queueStore = tx.objectStore('queue');

  // Guardar entidad completa (incluye type para el índice)
  await entityStore.put(entity);

  // Guardar operación en la cola
  await queueStore.add(op);

  await tx.done;
}

/**
 * Elimina una entidad y registra la operación en la cola.
 */
export async function remove(
  id: string,
  op: Operation,
): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(['entities', 'queue'], 'readwrite');
  tx.done.catch(() => undefined);
  const entityStore = tx.objectStore('entities');
  const queueStore = tx.objectStore('queue');

  await entityStore.delete(id);
  await queueStore.add(op);

  await tx.done;
}

/** Cambio de un lote: guardar (`entity`) o borrar (`deleteId`), siempre con su operación. */
export type BatchChange = { entity: Entity; op: Operation } | { deleteId: string; op: Operation };

/** Aplica varios cambios en una sola transacción: o entran todos o ninguno. */
export async function saveBatch(changes: BatchChange[]): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(['entities', 'queue'], 'readwrite');
  tx.done.catch(() => undefined);
  const entityStore = tx.objectStore('entities');
  const queueStore = tx.objectStore('queue');
  for (const change of changes) {
    if ('entity' in change) await entityStore.put(change.entity);
    else await entityStore.delete(change.deleteId);
    await queueStore.add(change.op);
  }
  await tx.done;
}

// ── Fotos ────────────────────────────────────────────────────────────────────

const MAX_PHOTOS = 20;

/**
 * Guarda una foto (Blob), crea el Attachment y registra la operación.
 * Rechaza si ya hay MAX_PHOTOS fotos locales para la receta.
 */
export async function addPhoto(
  recipeId: string,
  blob: Blob,
  attachmentId: string,
  op: Operation | null,
): Promise<void> {
  // Leer el archivo ANTES de abrir la transacción: un await ajeno a IndexedDB la cierra (Safari).
  const arrayBuffer = await blob.arrayBuffer();
  const db = await openDb();
  // Con servidor real la foto no viaja en la cola: se sube en dos pasos (uploads.ts).
  const tx = db.transaction(['blobs', 'entities', 'queue'], 'readwrite');
  tx.done.catch(() => undefined);
  const blobStore = tx.objectStore('blobs');
  const entityStore = tx.objectStore('entities');
  const queueStore = tx.objectStore('queue');

  const attachments = await entityStore.index('type').getAll('attachment');
  const localCount = attachments.filter((e) => e.data.status !== 'disponible').length;
  if (localCount >= MAX_PHOTOS) {
    tx.abort();
    throw new Error(
      `Límite de fotos alcanzado (${MAX_PHOTOS}).`,
    );
  }

  // Guardar blob como ArrayBuffer
  await blobStore.put({ id: attachmentId, data: arrayBuffer, mime: blob.type || 'image/jpeg' });

  // Guardar entidad Attachment
  const attachment: Entity = {
    type: 'attachment',
    data: {
      id: attachmentId,
      recipeId,
      mime: blob.type || 'image/jpeg',
      size: blob.size,
      status: 'local' as const,
    },
  };
  await entityStore.put(attachment);

  if (op) await queueStore.add(op);

  await tx.done;
}

/** Adjuntos aún no subidos al servidor. */
export async function pendingPhotos(): Promise<Attachment[]> {
  const db = await openDb();
  const all = (await db.getAllFromIndex('entities', 'type', 'attachment')) as { data: Attachment }[];
  return all.map((e) => e.data).filter((a) => a.status !== 'disponible');
}

/** Cambia el estado de subida de un adjunto (sin operación: no es un cambio del usuario). */
export async function setPhotoStatus(id: string, status: Attachment['status']): Promise<void> {
  const db = await openDb();
  const tx = db.transaction('entities', 'readwrite');
  tx.done.catch(() => undefined);
  const entity = (await tx.objectStore('entities').get(id)) as { type: 'attachment'; data: Attachment } | undefined;
  if (entity) await tx.objectStore('entities').put({ ...entity, data: { ...entity.data, status } });
  await tx.done;
}

/** Recupera una foto como Blob. */
export async function getPhoto(id: string): Promise<Blob | undefined> {
  const db = await openDb();
  const tx = db.transaction('blobs', 'readonly');
  const store = tx.objectStore('blobs');
  const result = await store.get(id);
  await tx.done;
  if (!result) return undefined;
  return new Blob([result.data], { type: result.mime });
}

// ── Cola de operaciones ─────────────────────────────────────────────────────

/** Operaciones pendientes ordenadas por fecha de creación. */
export async function pendingOps(): Promise<Operation[]> {
  const db = await openDb();
  const tx = db.transaction('queue', 'readonly');
  const store = tx.objectStore('queue');
  const index = store.index('createdAt');
  const results = await index.getAll();
  await tx.done;
  return results;
}

/** Borra operaciones de la cola por sus ids. */
export async function removeOps(ids: string[]): Promise<void> {
  const db = await openDb();
  const tx = db.transaction('queue', 'readwrite');
  const store = tx.objectStore('queue');
  for (const id of ids) {
    await store.delete(id);
  }
  await tx.done;
}

/** Sustituye todas las entidades de un tipo por las dadas, sin operaciones: proyección local de datos que manda el servidor (miembros). */
export async function replaceType(type: EntityType, entities: Entity[]): Promise<void> {
  const db = await openDb();
  const tx = db.transaction('entities', 'readwrite');
  tx.done.catch(() => undefined);
  const store = tx.objectStore('entities');
  for (const key of await store.index('type').getAllKeys(type)) await store.delete(key);
  for (const e of entities) await store.put(e);
  await tx.done;
}

// ── Reset ────────────────────────────────────────────────────────────────────

/** Borra todas las stores y cierra la conexión. */
export async function resetAll(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(['entities', 'queue', 'blobs', 'meta'], 'readwrite');
  tx.done.catch(() => undefined);
  await tx.objectStore('entities').clear();
  await tx.objectStore('queue').clear();
  await tx.objectStore('blobs').clear();
  await tx.objectStore('meta').clear();
  await tx.done;
  await db.close();
}
