import { openDb } from './db';
import type { PullResponse } from '../sync/types';

const SERVER_TYPES = ['task', 'calendarEvent', 'recipe', 'meal', 'shoppingItem', 'memberProfile', 'mealSuggestion', 'routine', 'swap'] as const;

/** Obtiene el cursor de pull guardado para un hogar. */
export async function getCursor(householdId: string): Promise<string | null> {
  const db = await openDb();
  const tx = db.transaction('meta', 'readonly');
  const store = tx.objectStore('meta');
  const result = await store.get(`pull-cursor:${householdId}`);
  await tx.done;
  return result?.value ?? null;
}

/** Obtiene la marca de verificación última. */
export async function getLastVerifiedAt(): Promise<string | null> {
  const db = await openDb();
  const tx = db.transaction('meta', 'readonly');
  const store = tx.objectStore('meta');
  const result = await store.get('last-verified-at');
  await tx.done;
  return result?.value ?? null;
}

/**
 * Aplica los cambios de pull en una sola transacción.
 * Las entidades con operaciones pendientes en `queue` se protegen.
 */
export async function applyPull(
  householdId: string,
  res: PullResponse,
  replaceAll: boolean,
  now: string,
): Promise<void> {
  const db = await openDb();
  // Una sola transacción: un cambio local guardado a la vez no puede quedar pisado por el pull.
  const writeTx = db.transaction(['entities', 'queue', 'meta'], 'readwrite');
  writeTx.done.catch(() => undefined);
  const entityStore = writeTx.objectStore('entities');
  const metaStore = writeTx.objectStore('meta');
  const allOps = (await writeTx.objectStore('queue').getAll()) as { entityId: string; operationId: string }[];
  const protectedIds = new Set<string>(allOps.map((op) => op.entityId));

  // 1. Aplicar cambios (saltando protegidos)
  for (const change of res.changes) {
    if (protectedIds.has(change.entityId)) continue;
    await entityStore.put({ type: change.entityType, data: { ...change.data, id: change.entityId, version: change.version } });
  }

  // 2. Aplicar borrados (saltando protegidos)
  // Acceso retirado (P-08): se borra aunque haya cambios locales y se descartan esos cambios,
  // que el servidor ya no aceptaría. Un borrado normal respeta el cambio local pendiente.
  const queueStore = writeTx.objectStore('queue');
  for (const removal of res.removed) {
    if (removal.reason === 'revoked') {
      for (const op of allOps) if (op.entityId === removal.entityId) await queueStore.delete(op.operationId);
    } else if (protectedIds.has(removal.entityId)) continue;
    await entityStore.delete(removal.entityId);
  }

  // 3. Si replaceAll, borrar entidades de SERVER_TYPES no enviadas
  if (replaceAll) {
    const sentIds = new Set(res.changes.map((c) => c.entityId));
    for (const type of SERVER_TYPES) {
      const allOfType = await entityStore.index('type').getAll(type);
      for (const entity of allOfType) {
        if (!sentIds.has(entity.data.id) && !protectedIds.has(entity.data.id)) {
          await entityStore.delete(entity.data.id);
        }
      }
    }
  }

  // 4. Guardar cursor y last-verified-at
  await metaStore.put({ key: `pull-cursor:${householdId}`, value: res.cursor });
  await metaStore.put({ key: 'last-verified-at', value: now });

  await writeTx.done;
}

/**
 * Vacía entidades de servidor y adjuntos, blobs, cola,
 * conflictos y cursor de pull.
 */
export async function purgeHousehold(): Promise<void> {
  const db = await openDb();
  // Todo o nada: si la app se cierra a mitad, la copia no queda medio borrada.
  const tx = db.transaction(['entities', 'blobs', 'queue', 'meta'], 'readwrite');
  tx.done.catch(() => undefined);
  const entityStore = tx.objectStore('entities');
  for (const type of [...SERVER_TYPES, 'attachment']) {
    for (const entity of (await entityStore.index('type').getAll(type)) as { data: { id: string } }[]) {
      await entityStore.delete(entity.data.id);
    }
  }
  await tx.objectStore('blobs').clear();
  await tx.objectStore('queue').clear();
  const metaStore = tx.objectStore('meta');
  for (const m of (await metaStore.getAll()) as { key: string }[]) {
    if (m.key.startsWith('conflict:') || m.key.startsWith('pull-cursor:') || m.key === 'last-verified-at') {
      await metaStore.delete(m.key);
    }
  }
  await tx.done;
}
