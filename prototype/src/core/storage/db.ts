import { openDB, type IDBPDatabase, type IDBPTransaction } from 'idb';
import { isUuid, MEMBER_IDS, remapIds } from '../ids';
import { fromLegacyAudience } from '../audience';

const DB_NAME = 'organizador';
let dbName = DB_NAME;

/** Con servidor real, cada cuenta y hogar tiene su propia base local: otra cuenta en el mismo dispositivo no ve estos datos. */
export function setDatabaseName(name: string): void {
  dbName = name;
}
/** v1: ids legibles ('task-lunes-1'). v2: UUID como pide el contrato (CON-02). v3: audiencia de eventos como objeto (audience.json). */
const DB_VERSION = 3;

/** Stores de IndexedDB para el organizador del hogar. */
export type StoreName = 'entities' | 'queue' | 'blobs' | 'meta';

type UpgradeTx = IDBPTransaction<unknown, StoreName[], 'versionchange'>;

/** Abre (o crea) la base de datos `organizador` con todas las stores. */
export async function openDb(): Promise<IDBPDatabase> {
  const db: IDBPDatabase = await openDB(dbName, DB_VERSION, {
    async upgrade(db, oldVersion, _newVersion, tx) {
      // Entidades: key = id, index por type y recipeId (para attachments)
      if (!db.objectStoreNames.contains('entities')) {
        const entitiesStore = db.createObjectStore('entities', { keyPath: 'data.id' });
        entitiesStore.createIndex('type', 'type', { unique: false });
        entitiesStore.createIndex('recipeId', 'data.recipeId', { unique: false });
      }

      // Cola de operaciones: key = operationId, index por createdAt
      if (!db.objectStoreNames.contains('queue')) {
        const queueStore = db.createObjectStore('queue', { keyPath: 'operationId' });
        queueStore.createIndex('createdAt', 'createdAt', { unique: false });
      }

      // Fotos: key = attachment id
      if (!db.objectStoreNames.contains('blobs')) {
        db.createObjectStore('blobs', { keyPath: 'id' });
      }

      // Metadatos: key = arbitrary string
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta', { keyPath: 'key' });
      }

      if (oldVersion === 1) await migrateToUuids(tx as unknown as UpgradeTx);
      if (oldVersion >= 1 && oldVersion < 3) await migrateEventAudience(tx as unknown as UpgradeTx);
    },
    // Si otra pestaña o una versión nueva de la app necesita actualizar la base, cedemos la conexión.
    blocking() {
      db.close();
    },
  });
  return db;
}

/**
 * v1 → v2: sustituye los ids legibles por UUID deterministas en entidades, fotos,
 * cola y conflictos, sin perder datos ni operaciones pendientes. Solo usa
 * peticiones de la propia transacción de actualización.
 */
async function migrateToUuids(tx: UpgradeTx): Promise<void> {
  const entities = tx.objectStore('entities');
  const blobs = tx.objectStore('blobs');
  const queue = tx.objectStore('queue');
  const meta = tx.objectStore('meta');

  const allEntities = (await entities.getAll()) as { type: string; data: { id: string } }[];
  const allBlobs = (await blobs.getAll()) as { id: string }[];
  const allOps = (await queue.getAll()) as { operationId: string; entityId: string }[];
  const allMeta = (await meta.getAll()) as { key: string }[];

  const ids = new Set<string>(['hogar-ana', ...Object.keys(MEMBER_IDS)]);
  for (const e of allEntities) if (!isUuid(e.data.id)) ids.add(e.data.id);
  for (const b of allBlobs) if (!isUuid(b.id)) ids.add(b.id);
  for (const op of allOps) if (!isUuid(op.entityId)) ids.add(op.entityId);

  for (const e of allEntities) {
    if (isUuid(e.data.id) && !needsRemap(e, ids)) continue;
    await entities.delete(e.data.id);
    await entities.put(remapIds(e, ids));
  }
  for (const b of allBlobs) {
    if (!ids.has(b.id) && !needsRemap(b, ids)) continue;
    await blobs.delete(b.id);
    await blobs.put(remapIds(b, ids));
  }
  // operationId es la clave de idempotencia: no cambia.
  for (const op of allOps) {
    if (needsRemap(op, ids)) await queue.put(remapIds(op, ids));
  }
  for (const m of allMeta) {
    if (m.key.startsWith('conflict:') && needsRemap(m, ids)) await meta.put(remapIds(m, ids));
  }
}

function needsRemap(value: unknown, ids: Set<string>): boolean {
  if (typeof value === 'string') return ids.has(value);
  if (Array.isArray(value)) return value.some((v) => needsRemap(v, ids));
  if (value && typeof value === 'object') return Object.values(value).some((v) => needsRemap(v, ids));
  return false;
}

/** v2 → v3: la audiencia de los eventos pasa de lista de ids a objeto, también en la cola. */
async function migrateEventAudience(tx: UpgradeTx): Promise<void> {
  const convert = <T extends { audience?: unknown; ownerId?: string }>(data: T): T => {
    if (!Array.isArray(data.audience)) return data;
    const { ownerId, audience } = fromLegacyAudience(data.audience as string[], MEMBER_IDS['member-ana']);
    return { ...data, ownerId, audience };
  };
  const entities = tx.objectStore('entities');
  for (const e of (await entities.index('type').getAll('calendarEvent')) as { type: string; data: { audience?: unknown } }[]) {
    if (Array.isArray(e.data.audience)) await entities.put({ ...e, data: convert(e.data) });
  }
  const queue = tx.objectStore('queue');
  for (const op of (await queue.getAll()) as { entityType: string; payload: unknown }[]) {
    if (op.entityType === 'calendarEvent' && op.payload && typeof op.payload === 'object' && Array.isArray((op.payload as { audience?: unknown }).audience)) {
      await queue.put({ ...op, payload: convert(op.payload as { audience?: unknown }) });
    }
  }
}
