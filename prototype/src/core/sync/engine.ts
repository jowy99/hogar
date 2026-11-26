import { openDb } from '../storage/db';
import type { ConflictCurrent, OpConflict, Operation, OpResult } from '../model';
import type { SyncStatus } from './types';
import type { SyncAdapter } from './adapter';
import { pendingOps, removeOps } from '../storage/repo';

let currentStatus: SyncStatus = { online: true, pending: 0, conflicts: [], lastSyncAt: null };
const listeners = new Set<(status: SyncStatus) => void>();

/** Notifica a todos los suscriptores. */
function notify(): void {
  for (const fn of listeners) {
    fn(currentStatus);
  }
}

/** Suscripción a cambios de estado. Devuelve función de cancelación. */
export function subscribe(fn: (status: SyncStatus) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Lee el estado actual. */
export function status(): SyncStatus {
  return { ...currentStatus };
}

/** Actualiza el estado y notifica. */
function updateStatus(partial: Partial<SyncStatus>): void {
  currentStatus = { ...currentStatus, ...partial };
  notify();
}

/** Borra operaciones de la cola tras aplicarlas. */
async function acknowledgeOps(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  await removeOps(ids);
}

/** Intenta enviar operaciones con reintento exponencial (1s, 2s, 4s…). */
async function pushWithRetry(
  adapter: SyncAdapter,
  deviceId: string,
  ops: Operation[],
  maxDelay = 60_000,
): Promise<Record<string, OpResult>> {
  let lastError: unknown;
  let delay = 1000;

  while (delay <= maxDelay) {
    try {
      return await adapter.push(deviceId, ops);
    } catch (err) {
      lastError = err;
      await new Promise((r) => setTimeout(r, delay));
      delay *= 2;
    }
  }

  throw lastError;
}

/** Envía la cola al servidor y actualiza estado local. */
export async function syncNow(
  adapter: SyncAdapter,
  deviceId: string,
  maxRetryDelay = 60_000,
): Promise<SyncStatus> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    updateStatus({ online: false, pending: (await pendingOps()).length });
    return status();
  }

  const ops = await pendingOps();

  if (ops.length === 0) {
    return status();
  }

  updateStatus({ online: true, pending: ops.length });

  const appliedIds: string[] = [];
  const conflictOps: { op: Operation; result: OpResult }[] = [];

  try {
    const results = await pushWithRetry(adapter, deviceId, ops, maxRetryDelay);

    for (const [opId, result] of Object.entries(results)) {
      if (result.status === 'applied') {
        appliedIds.push(opId);
      } else if (result.status === 'conflict') {
        const op = ops.find((o) => o.operationId === opId);
        if (op) conflictOps.push({ op, result });
      }
      // waiting_dependency y rejected se dejan en cola
    }

    // Los conflictos se guardan en meta ANTES de sacarlos de la cola: si falla el guardado, la operación sigue en cola y no se pierde.
    for (const { op, result } of conflictOps) {
      await saveConflict(op, (result as OpConflict).current);
    }
    await acknowledgeOps([...appliedIds, ...conflictOps.map((c) => c.op.operationId)]);
  } catch {
    // Error persistente: la cola se mantiene intacta
    updateStatus({ online: false });
  }

  const pending = await pendingOps();
  const conflicts = await loadConflicts();

  updateStatus({
    pending: pending.length,
    conflicts,
    lastSyncAt: new Date().toISOString(),
  });

  return status();
}

/** Guarda un conflicto en la store meta. */
async function saveConflict(op: Operation, current: unknown): Promise<void> {
  const db = await openDb();
  const tx = db.transaction('meta', 'readwrite');
  await tx.objectStore('meta').put({
    key: `conflict:${op.operationId}`,
    operation: op,
    current,
    createdAt: new Date().toISOString(),
  });
  await tx.done;
}

/** Carga todos los conflictos almacenados. */
export async function loadConflicts(): Promise<SyncStatus['conflicts']> {
  try {
    const db = await openDb();
    const tx = db.transaction('meta', 'readonly');
    const store = tx.objectStore('meta');
    const all = await store.getAll();
    await tx.done;
    return all
      .filter((item: { key: string }) => item.key.startsWith('conflict:'))
      .map((item: { operation: Operation; current: unknown }) => {
        const raw = item.current;
        // Normaliza formato antiguo { type, data } al nuevo { version, data }
        if (raw && typeof raw === 'object' && 'type' in raw && 'data' in raw) {
          const old = raw as { type: string; data: Record<string, unknown> };
          return {
            operation: item.operation,
            current: { version: (old.data as { version: number }).version, data: old.data },
          };
        }
        return {
          operation: item.operation,
          current: raw as ConflictCurrent,
        };
      });
  } catch {
    return [];
  }
}

/** Reinicia el estado del motor (para pruebas). */
export function clearEngine(): void {
  currentStatus = { online: true, pending: 0, conflicts: [], lastSyncAt: null };
  listeners.clear();
}
