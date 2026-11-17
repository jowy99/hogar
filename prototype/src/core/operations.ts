import type {
  Entity,
  EntityType,
  Operation,
  OpRejected,
  OpResult,
} from './model';

/** Genera una operación de creación. */
export function createOp(
  scopeId: string,
  entityId: string,
  entityType: EntityType,
  payload: unknown,
  dependsOn: string[] = [],
): Operation {
  return {
    operationId: crypto.randomUUID(),
    scopeId,
    entityId,
    entityType,
    action: 'create',
    baseVersion: null,
    dependsOn,
    payload,
    createdAt: new Date().toISOString(),
  };
}

/** Genera una operación de actualización. */
export function updateOp(
  scopeId: string,
  entityId: string,
  entityType: EntityType,
  baseVersion: number,
  payload: unknown,
  dependsOn: string[] = [],
): Operation {
  return {
    operationId: crypto.randomUUID(),
    scopeId,
    entityId,
    entityType,
    action: 'update',
    baseVersion,
    dependsOn,
    payload,
    createdAt: new Date().toISOString(),
  };
}

/** Genera una operación de eliminación. */
export function deleteOp(
  scopeId: string,
  entityId: string,
  entityType: EntityType,
  baseVersion: number,
  dependsOn: string[] = [],
): Operation {
  return {
    operationId: crypto.randomUUID(),
    scopeId,
    entityId,
    entityType,
    action: 'delete',
    baseVersion,
    dependsOn,
    payload: {},
    createdAt: new Date().toISOString(),
  };
}

/** Genera una operación de marcar como comprada. */
export function markPurchasedOp(
  scopeId: string,
  entityId: string,
  baseVersion: number,
  dependsOn: string[] = [],
): Operation {
  return {
    operationId: crypto.randomUUID(),
    scopeId,
    entityId,
    entityType: 'shoppingItem',
    action: 'markPurchased',
    baseVersion,
    dependsOn,
    payload: { purchased: true },
    createdAt: new Date().toISOString(),
  };
}

/** Aplica una operación de creación sobre una entidad. */
export function applyCreate(
  _entity: Entity,
  baseVersion: number | null,
): OpResult {
  if (baseVersion !== null) {
    return { status: 'rejected', code: 'VERSION_MISMATCH' };
  }
  return { status: 'applied', version: 1 };
}

/** Entidades con versión para actualización y eliminación. */
type VersionedEntity = Extract<Entity, { type: 'task' | 'calendarEvent' | 'recipe' | 'meal' | 'shoppingItem' }>;

/** Aplica una operación de actualización. */
export function applyUpdate(
  current: VersionedEntity,
  baseVersion: number,
): OpResult {
  if (current.data.version !== baseVersion) {
    return { status: 'conflict', current: { version: current.data.version, data: current.data } };
  }
  return { status: 'applied', version: current.data.version + 1 };
}

/** Aplica una operación de eliminación. */
export function applyDelete(
  current: VersionedEntity,
  baseVersion: number,
): OpResult {
  if (current.data.version !== baseVersion) {
    return { status: 'conflict', current: { version: current.data.version, data: current.data } };
  }
  return { status: 'applied', version: current.data.version + 1 };
}

/** Aplica una operación de markPurchased. */
export function applyMarkPurchased(
  current: VersionedEntity,
  baseVersion: number,
): OpResult {
  if (current.type !== 'shoppingItem') {
    return { status: 'rejected', code: 'ENTITY_NOT_FOUND' };
  }
  if (current.data.version !== baseVersion) {
    return { status: 'conflict', current: { version: current.data.version, data: current.data } };
  }
  return { status: 'applied', version: current.data.version + 1 };
}

/** Comprueba si una operación tiene dependencias pendientes. */
export function hasPendingDependencies(
  operation: Operation,
  appliedIds: Set<string>,
): boolean {
  return operation.dependsOn.some((dep) => !appliedIds.has(dep));
}

/** Serializa un valor en una cadena estable (claves ordenadas, arrays intactos). */
function stableStringify(v: unknown): string {
  if (v == null) return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(',')}]`;
  if (typeof v === 'object') {
    const keys = Object.keys(v).sort();
    const pairs = keys.map((k) => `${k}:${stableStringify((v as Record<string, unknown>)[k])}`);
    return `{${pairs.join(',')}}`;
  }
  return JSON.stringify(v);
}

/** Verifica si una operación es una reutilización inválida. */
export function checkReuse(
  knownOps: Map<string, unknown>,
  operation: Operation,
): OpRejected | null {
  const existing = knownOps.get(operation.operationId);
  if (existing !== undefined && stableStringify(existing) !== stableStringify(operation.payload)) {
    return { status: 'rejected', code: 'INVALID_OPERATION_REUSE' };
  }
  return null;
}

/** Resuelve el resultado de aplicar una operación sobre una entidad existente. */
export function resolveOp(
  action: Operation['action'],
  entity: Entity | undefined,
  baseVersion: number | null,
): OpResult {
  if (action === 'create') {
    return applyCreate(entity!, baseVersion);
  }
  if (action === 'update') {
    if (!entity) {
      return { status: 'rejected', code: 'ENTITY_NOT_FOUND' };
    }
    return applyUpdate(entity as VersionedEntity, baseVersion!);
  }
  if (action === 'delete') {
    if (!entity) {
      return { status: 'rejected', code: 'ENTITY_NOT_FOUND' };
    }
    return applyDelete(entity as VersionedEntity, baseVersion!);
  }
  if (action === 'markPurchased') {
    if (!entity) {
      return { status: 'rejected', code: 'ENTITY_NOT_FOUND' };
    }
    return applyMarkPurchased(entity as VersionedEntity, baseVersion!);
  }
  return { status: 'rejected', code: 'ENTITY_NOT_FOUND' };
}
