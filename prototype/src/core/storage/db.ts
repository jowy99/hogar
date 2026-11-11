import { openDB } from 'idb';

const DB_NAME = 'organizador';
const DB_VERSION = 1;

/** Stores de IndexedDB para el organizador del hogar. */
export type StoreName = 'entities' | 'queue' | 'blobs' | 'meta';

/** Abre (o crea) la base de datos `organizador` con todas las stores. */
export async function openDb(): Promise<ReturnType<typeof openDB>> {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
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
    },
  });
}
