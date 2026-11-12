import type { Entity, Operation, OpResult } from '../model';
import type { SyncAdapter } from './adapter';
import { checkReuse, hasPendingDependencies, resolveOp } from '../operations';

const entities = new Map<string, Entity>();
const knownOps = new Map<string, { payload: unknown; result: OpResult }>();
const forceConflictIds = new Set<string>();

/** Inserta una entidad en el estado del servidor simulado. */
export function setEntity(entity: Entity): void {
  entities.set(entity.data.id, entity);
}

/** Fuerza un conflicto en la próxima operación sobre ese entityId (una sola vez). */
export function forceConflictFor(entityId: string): void {
  forceConflictIds.add(entityId);
}

/** Borra todo el estado del servidor simulado. */
export function clearServer(): void {
  entities.clear();
  knownOps.clear();
  forceConflictIds.clear();
}

/** Adaptador simulado para pruebas. */
export const fakeAdapter: SyncAdapter = {
  async push(_deviceId: string, ops: Operation[]): Promise<Record<string, OpResult>> {
    const results: Record<string, OpResult> = {};

    for (const op of ops) {
      // Idempotencia: mismo operationId → mismo recibo (solo si payload coincide)
      const known = knownOps.get(op.operationId);
      if (known && known.payload === op.payload) {
        results[op.operationId] = known.result;
        continue;
      }

      // Reutilización inválida (mismo id, payload distinto)
      const payloadMap = new Map<string, unknown>();
      for (const [id, entry] of knownOps) {
        payloadMap.set(id, entry.payload);
      }
      const reuse = checkReuse(payloadMap, op);
      if (reuse) {
        results[op.operationId] = reuse;
        knownOps.set(op.operationId, { payload: op.payload, result: reuse });
        continue;
      }

      // Dependencias pendientes
      const appliedIds = new Set(
        [...knownOps.entries()]
          .filter(([, entry]) => entry.result.status === 'applied')
          .map(([id]) => id),
      );
      if (hasPendingDependencies(op, appliedIds)) {
        const waiting: OpResult = { status: 'waiting_dependency' };
        results[op.operationId] = waiting;
        knownOps.set(op.operationId, { payload: op.payload, result: waiting });
        continue;
      }

      // Conflicto forzado (pruebas)
      if (forceConflictIds.has(op.entityId)) {
        forceConflictIds.delete(op.entityId);
        const current = entities.get(op.entityId);
        const conflict: OpResult = current
          ? { status: 'conflict', current: { version: (current.data as { version: number }).version, data: current.data } }
          : { status: 'rejected', code: 'ENTITY_NOT_FOUND' };
        results[op.operationId] = conflict;
        knownOps.set(op.operationId, { payload: op.payload, result: conflict });
        continue;
      }

      // Aplicar operación
      let result: OpResult;

      if (op.action === 'create') {
        if (op.baseVersion !== null) {
          result = { status: 'rejected', code: 'VERSION_MISMATCH' };
        } else {
          const entity = { type: op.entityType, data: op.payload } as Entity;
          entities.set(op.entityId, entity);
          result = { status: 'applied', version: 1 };
        }
      } else {
        const current = entities.get(op.entityId);
        result = resolveOp(op.action, current, op.baseVersion);

        if (result.status === 'applied') {
          if (op.action === 'update') {
            const updated = {
              type: op.entityType,
              data: { ...(op.payload as object), version: result.version },
            } as Entity;
            entities.set(op.entityId, updated);
          } else if (op.action === 'markPurchased' && current) {
            entities.set(op.entityId, {
              ...current,
              data: { ...current.data, purchased: true, version: result.version },
            } as Entity);
          } else if (op.action === 'delete') {
            entities.delete(op.entityId);
          }
        }
      }

      results[op.operationId] = result;
      knownOps.set(op.operationId, { payload: op.payload, result });
    }

    return results;
  },
};
