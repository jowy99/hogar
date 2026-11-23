import { createHash } from 'node:crypto';
import type { DB } from '../app.ts';
import { canSee, canWrite, isValidAudience } from '../access.ts';
import { validator } from '../schemas.ts';
import { occurrences, canConfirmSwap } from '../../../contracts/lib/routines.ts';

/** Esquema del payload de cada entidad que no tiene validación propia más abajo (S-03). */
const ENTITY_SCHEMAS: Record<string, string> = {
  task: 'task.json',
  calendarEvent: 'calendar-event.json',
  recipe: 'recipe.json',
  shoppingItem: 'shopping-item.json',
  meal: 'meal-entity.json',
};

type Tx = { query: (text: string, params?: unknown[]) => Promise<unknown[]> };

async function isMember(tx: Tx, accountId: string, householdId: string): Promise<boolean> {
  const rows = await tx.query(`SELECT 1 FROM memberships WHERE account_id = $1 AND household_id = $2`, [accountId, householdId]);
  return (rows as unknown[]).length > 0;
}

/** Forma y referencias del payload de las entidades simples. null si es válido. */
async function checkEntityPayload(tx: Tx, entityType: string, payload: Record<string, unknown>, scopeId: string): Promise<'VALIDATION_FAILED' | null> {
  const schema = ENTITY_SCHEMAS[entityType];
  if (!schema) return null;
  if (!validator(schema)(payload)) return 'VALIDATION_FAILED';
  // Una tarea solo se asigna a alguien del hogar.
  if (entityType === 'task' && !(await isMember(tx, payload.assigneeId as string, scopeId))) return 'VALIDATION_FAILED';
  return null;
}

export interface Operation {
  operationId: string;
  scopeId: string;
  entityId: string;
  entityType: string;
  action: 'create' | 'update' | 'delete' | 'markPurchased';
  baseVersion: number | null;
  dependsOn: string[];
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface PushRequest {
  deviceId: string;
  operations: Operation[];
}

export interface AppliedResult {
  status: 'applied';
  version: number;
}

export interface ConflictResult {
  status: 'conflict';
  current: { version: number; data: Record<string, unknown> };
}

export interface RejectedResult {
  status: 'rejected';
  code: string;
}

export interface WaitingDependencyResult {
  status: 'waiting_dependency';
}

export type OpResult = AppliedResult | ConflictResult | RejectedResult | WaitingDependencyResult;

export interface PushResponse {
  results: Record<string, OpResult>;
}

/** JSON con las claves ordenadas a todos los niveles, para que el hash no dependa del orden. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>
    return `{${Object.keys(obj).sort().map((k) => `${JSON.stringify(k)}:${canonical(obj[k])}`).join(',')}}`
  }
  return JSON.stringify(value)
}

/** Huella de la operación completa (no solo del payload): mismo id con otra versión base o acción también es reutilización inválida. */
function computePayloadHash(operation: Operation): string {
  return createHash('sha256').update(canonical(operation)).digest('hex')
}

/** Devuelve quién tiene el turno de una ocurrencia y la versión de la rutina, o `null`. */
async function assigneeOf(
  tx: { query: (text: string, params?: unknown[]) => Promise<unknown[]> },
  householdId: string,
  routineId: string,
  date: string,
  excludeSwapId?: string,
): Promise<{ assignee: string | null; version: number } | null> {
  const routineRows = await tx.query(
    `SELECT version, data FROM entities WHERE id = $1 AND household_id = $2 AND type = 'routine' AND deleted = FALSE`,
    [routineId, householdId]
  );
  const routines = routineRows as { version: number; data: Record<string, unknown> }[];
  if (routines.length === 0) return null;
  const routine = routines[0].data as Record<string, unknown>;

  let swapRows;
  if (excludeSwapId) {
    swapRows = await tx.query(
      `SELECT data FROM entities WHERE household_id = $1 AND type = 'swap' AND deleted = FALSE AND id != $2`,
      [householdId, excludeSwapId]
    );
  } else {
    swapRows = await tx.query(
      `SELECT data FROM entities WHERE household_id = $1 AND type = 'swap' AND deleted = FALSE`,
      [householdId]
    );
  }
  const swaps = (swapRows as { data: Record<string, unknown> }[]).map(r => r.data as Record<string, unknown>);

  const occs = occurrences(routineId, routine as any, date, date, swaps as any);
  if (occs.length === 0) return null;

  return { assignee: occs[0].assignee, version: routines[0].version };
}

/**
 * Process a single push request. Each operation runs in its own transaction.
 */
export async function processPush(
  db: DB,
  accountId: string,
  deviceId: string,
  body: PushRequest
): Promise<PushResponse> {
  const results: Record<string, OpResult> = {};

  for (const operation of body.operations) {
    const result = await db.transaction(async (tx) => {
      // 1. Verify household membership (scopeId = householdId) and resolve role
      const membershipRows = await tx.query(
        `SELECT role FROM memberships WHERE account_id = $1 AND household_id = $2`,
        [accountId, operation.scopeId]
      );
      if ((membershipRows as unknown[]).length === 0) {
        return { status: 'rejected' as const, code: 'NOT_FOUND' } as OpResult;
      }
      const membership = membershipRows as { role: string }[];
      const viewerRole = membership[0].role as 'admin' | 'adult' | 'minor';

      // 2. Compute payload hash
      const payloadHash = computePayloadHash(operation);

      // 3. Idempotency check
      const receiptRows = await tx.query(
        `SELECT payload_hash, result FROM receipts WHERE operation_id = $1`,
        [operation.operationId]
      );
      const receipts = receiptRows as { payload_hash: string; result: unknown }[];
      if (receipts.length > 0) {
        if (receipts[0].payload_hash === payloadHash) {
          return receipts[0].result as OpResult;
        }
        // Same id, different hash → INVALID_OPERATION_REUSE (no new receipt saved)
        return { status: 'rejected' as const, code: 'INVALID_OPERATION_REUSE' } as OpResult;
      }

      // 4. dependsOn check
      if (operation.dependsOn.length > 0) {
        const placeholders = operation.dependsOn.map((_, i) => `$${i + 1}`).join(', ');
        const depRows = await tx.query(
          `SELECT 1 FROM receipts WHERE operation_id IN (${placeholders}) AND result->>'status' = 'applied'`,
          operation.dependsOn
        );
        if ((depRows as unknown[]).length < operation.dependsOn.length) {
          return { status: 'waiting_dependency' as const } as OpResult;
        }
      }

      // 5. Process the operation
      return await processOperation(tx, operation, payloadHash, accountId, deviceId, viewerRole);
    });

    results[operation.operationId] = result;
  }

  return { results };
}

/** Todas las personas que nombra una rutina: turnos, días y cambios sueltos. */
function routinePeople(data: Record<string, unknown>): Set<string> {
  const a = (data.assignment ?? {}) as { people?: string[]; byWeekday?: Record<string, string> };
  const ex = (data.exceptions ?? []) as { assigneeId?: string }[];
  return new Set([...(a.people ?? []), ...Object.values(a.byWeekday ?? {}), ...ex.flatMap((x) => (x.assigneeId ? [x.assigneeId] : []))]);
}

/** true si las dos versiones de la tarea solo difieren en `done`. */
function onlyDoneChanged(before: Record<string, unknown>, after: Record<string, unknown>): boolean {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  keys.delete('done');
  return [...keys].every((k) => JSON.stringify(before[k] ?? null) === JSON.stringify(after[k] ?? null));
}

async function processOperation(
  tx: { query: (text: string, params?: unknown[]) => Promise<unknown[]> },
  operation: Operation,
  payloadHash: string,
  accountId: string,
  deviceId: string,
  viewerRole: 'admin' | 'adult' | 'minor'
): Promise<OpResult> {
  const { action, entityId, baseVersion, payload, operationId, scopeId, entityType } = operation;

  const viewer = { accountId, role: viewerRole };

  switch (action) {
    case 'create': {
      // Validate audience shape before creating
      const plCreate = payload as Record<string, unknown>;
      if ('audience' in plCreate && plCreate.audience !== undefined && !isValidAudience(plCreate.audience)) {
        return { status: 'rejected', code: 'VALIDATION_FAILED' };
      }

      // Check write permission before creating
      if (!canWrite(viewer, { type: entityType, data: payload as Record<string, unknown> }, 'create')) {
        return { status: 'rejected', code: 'FORBIDDEN' };
      }

      const invalid = await checkEntityPayload(tx, entityType, payload, scopeId);
      if (invalid) return { status: 'rejected', code: invalid };
      // Un evento se crea siempre a nombre de quien lo crea: nadie lo pone a nombre de otra persona.
      if (entityType === 'calendarEvent' && payload.ownerId !== accountId) {
        return { status: 'rejected', code: 'FORBIDDEN' };
      }

      // memberProfile: schema validation, membership, uniqueness
      if (entityType === 'memberProfile') {
        const mpValidator = validator('member-profile.json');
        if (!mpValidator(payload)) {
          return { status: 'rejected', code: 'VALIDATION_FAILED' };
        }
        const accountId = payload.accountId as string;
        const memberRows = await tx.query(
          `SELECT 1 FROM memberships WHERE account_id = $1 AND household_id = $2`,
          [accountId, scopeId]
        );
        if ((memberRows as unknown[]).length === 0) {
          return { status: 'rejected', code: 'VALIDATION_FAILED' };
        }
        const dupRows = await tx.query(
          `SELECT id FROM entities WHERE household_id = $1 AND type = $2 AND deleted = FALSE AND data->>'accountId' = $3`,
          [scopeId, 'memberProfile', accountId]
        );
        if ((dupRows as unknown[]).length > 0) {
          return { status: 'rejected', code: 'VALIDATION_FAILED' };
        }
      }

      // mealSuggestion: schema validation and meal existence
      if (entityType === 'mealSuggestion') {
        const msValidator = validator('meal-suggestion.json');
        if (!msValidator(payload)) {
          return { status: 'rejected', code: 'VALIDATION_FAILED' };
        }
        const mealId = payload.mealId as string;
        const mealRows = await tx.query(
          `SELECT id FROM entities WHERE id = $1 AND household_id = $2 AND type = 'meal' AND deleted = FALSE`,
          [mealId, scopeId]
        );
        if ((mealRows as unknown[]).length === 0) {
          return { status: 'rejected', code: 'VALIDATION_FAILED' };
        }
      }

      // routine: schema validation and membership check
      if (entityType === 'routine') {
        const rValidator = validator('routine.json');
        if (!rValidator(payload)) {
          return { status: 'rejected', code: 'VALIDATION_FAILED' };
        }
        for (const personId of routinePeople(payload)) {
          if (!(await isMember(tx, personId, scopeId))) return { status: 'rejected', code: 'VALIDATION_FAILED' };
        }
      }

      // swap: schema validation, status/acceptance, assignee checks
      if (entityType === 'swap') {
        const sValidator = validator('swap.json');
        if (!sValidator(payload)) {
          return { status: 'rejected', code: 'VALIDATION_FAILED' };
        }
        if (payload.status !== 'proposed') {
          return { status: 'rejected', code: 'VALIDATION_FAILED' };
        }
        if (payload.acceptedByFrom !== true || payload.acceptedByTo !== false) {
          return { status: 'rejected', code: 'VALIDATION_FAILED' };
        }
        const from = payload.from as string;
        const occ = payload.occurrence as { routineId: string; date: string };
        const occResult = await assigneeOf(tx, scopeId, occ.routineId, occ.date);
        if (!occResult || occResult.assignee !== from || occResult.version !== (payload.basedOnVersion as number)) {
          return { status: 'rejected', code: 'VALIDATION_FAILED' };
        }
        const comp = payload.compensation as Record<string, unknown> | null;
        if (comp) {
          const compResult = await assigneeOf(tx, scopeId, (comp as { routineId: string }).routineId, (comp as { date: string }).date);
          if (!compResult || compResult.assignee !== (payload.to as string)) {
            return { status: 'rejected', code: 'VALIDATION_FAILED' };
          }
        }
      }

      const existing = await tx.query(
        `SELECT id FROM entities WHERE id = $1`,
        [entityId]
      );
      if ((existing as unknown[]).length > 0) {
        return { status: 'rejected', code: 'VALIDATION_FAILED' };
      }

      await tx.query(
        `INSERT INTO entities (id, household_id, type, version, data, deleted) VALUES ($1, $2, $3, 1, $4, FALSE)`,
        [entityId, scopeId, entityType, JSON.stringify(payload)]
      );

      await tx.query(
        `INSERT INTO changes (household_id, entity_id, type, version, kind) VALUES ($1, $2, $3, 1, 'upsert')`,
        [scopeId, entityId, entityType]
      );

      await tx.query(
        `INSERT INTO receipts (operation_id, account_id, device_id, payload_hash, result) VALUES ($1, $2, $3, $4, $5)`,
        [operationId, accountId, deviceId, payloadHash, JSON.stringify({ status: 'applied', version: 1 })]
      );

      return { status: 'applied', version: 1 };
    }

    case 'update': {
      return await handleUpdate(tx, operation, payloadHash, payload, accountId, deviceId, viewerRole);
    }

    case 'delete': {
      return await handleDelete(tx, operation, payloadHash, accountId, deviceId, viewerRole);
    }

    case 'markPurchased': {
      return await handleMarkPurchased(tx, operation, payloadHash, accountId, deviceId, viewerRole);
    }

    default:
      return { status: 'rejected', code: 'VALIDATION_FAILED' };
  }
}

async function handleUpdate(
  tx: { query: (text: string, params?: unknown[]) => Promise<unknown[]> },
  operation: Operation,
  payloadHash: string,
  payload: Record<string, unknown>,
  accountId: string,
  deviceId: string,
  viewerRole: 'admin' | 'adult' | 'minor'
): Promise<OpResult> {
  const { entityId, baseVersion, operationId, scopeId, entityType } = operation;

  const entityRows = await tx.query(
    // Siempre dentro del hogar de la operación y del mismo tipo: una entidad de otro hogar no existe para esta cuenta.
    `SELECT version, data FROM entities WHERE id = $1 AND household_id = $2 AND type = $3 AND deleted = FALSE`,
    [entityId, scopeId, operation.entityType]
  );
  const entities = entityRows as { version: number; data: Record<string, unknown> }[];

  if (entities.length === 0) {
    return { status: 'rejected', code: 'ENTITY_NOT_FOUND' };
  }

  const current = entities[0];
  const entity = { type: entityType, data: current.data as Record<string, unknown> };
  const viewer = { accountId, role: viewerRole };

  // Validate audience shape on the new payload before access checks
  const plUpdate = payload as Record<string, unknown>;
  if ('audience' in plUpdate && plUpdate.audience !== undefined && !isValidAudience(plUpdate.audience)) {
    return { status: 'rejected', code: 'VALIDATION_FAILED' };
  }

  // Access checks BEFORE version check
  if (!canSee(viewer, entity)) {
    return { status: 'rejected', code: 'NOT_FOUND' };
  }
  if (!canWrite(viewer, entity, 'update')) {
    return { status: 'rejected', code: 'FORBIDDEN' };
  }

  const invalid = await checkEntityPayload(tx, entityType, payload, scopeId);
  if (invalid) return { status: 'rejected', code: invalid };
  // El dueño de un evento no cambia.
  if (entityType === 'calendarEvent' && payload.ownerId !== current.data.ownerId) {
    return { status: 'rejected', code: 'VALIDATION_FAILED' };
  }
  // Un menor solo marca su tarea como hecha o pendiente; cambiarla es cosa de los adultos (decisión del 23-11-2026).
  if (entityType === 'task' && viewerRole === 'minor' && !onlyDoneChanged(current.data, payload)) {
    return { status: 'rejected', code: 'FORBIDDEN' };
  }

  // memberProfile: schema validation and accountId immutability
  if (entityType === 'memberProfile') {
    const mpValidator = validator('member-profile.json');
    if (!mpValidator(payload)) {
      return { status: 'rejected', code: 'VALIDATION_FAILED' };
    }
    if (payload.accountId !== current.data.accountId) {
      return { status: 'rejected', code: 'VALIDATION_FAILED' };
    }
  }

  // mealSuggestion: schema validation and immutability of proposedBy and mealId
  if (entityType === 'mealSuggestion') {
    const msValidator = validator('meal-suggestion.json');
    if (!msValidator(payload)) {
      return { status: 'rejected', code: 'VALIDATION_FAILED' };
    }
    if (payload.proposedBy !== current.data.proposedBy) {
      return { status: 'rejected', code: 'VALIDATION_FAILED' };
    }
    if (payload.mealId !== current.data.mealId) {
      return { status: 'rejected', code: 'VALIDATION_FAILED' };
    }
  }

  // routine: schema validation and membership check
  if (entityType === 'routine') {
    const rValidator = validator('routine.json');
    if (!rValidator(payload)) {
      return { status: 'rejected', code: 'VALIDATION_FAILED' };
    }
    // Quien ya estaba en la rutina puede haberse ido del hogar: no impide editarla o terminarla.
    const before = routinePeople(current.data);
    for (const personId of routinePeople(payload)) {
      if (!before.has(personId) && !(await isMember(tx, personId, scopeId))) return { status: 'rejected', code: 'VALIDATION_FAILED' };
    }
  }

  // swap: schema validation, immutability, authenticated acceptances, state transitions
  if (entityType === 'swap') {
    const sValidator = validator('swap.json');
    if (!sValidator(payload)) {
      return { status: 'rejected', code: 'VALIDATION_FAILED' };
    }
    // Immutability checks
    // Objetos: se comparan por contenido, no por referencia.
    if (canonical(payload.occurrence) !== canonical(current.data.occurrence)) {
      return { status: 'rejected', code: 'VALIDATION_FAILED' };
    }
    if (payload.from !== current.data.from) {
      return { status: 'rejected', code: 'VALIDATION_FAILED' };
    }
    if (payload.to !== current.data.to) {
      return { status: 'rejected', code: 'VALIDATION_FAILED' };
    }
    if (canonical(payload.compensation) !== canonical(current.data.compensation)) {
      return { status: 'rejected', code: 'VALIDATION_FAILED' };
    }
    if (payload.basedOnVersion !== current.data.basedOnVersion) {
      return { status: 'rejected', code: 'VALIDATION_FAILED' };
    }
    // Authenticated acceptances
    const currentTo = current.data.acceptedByTo as boolean;
    const currentFrom = current.data.acceptedByFrom as boolean;
    const newTo = payload.acceptedByTo as boolean;
    const newFrom = payload.acceptedByFrom as boolean;
    if (newTo !== currentTo && (payload.to as string) !== accountId) {
      return { status: 'rejected', code: 'FORBIDDEN' };
    }
    if (newFrom !== currentFrom && (payload.from as string) !== accountId) {
      return { status: 'rejected', code: 'FORBIDDEN' };
    }
    // State transitions
    const currentStatus = current.data.status as string;
    const newStatus = payload.status as string;
    if (newStatus !== currentStatus) {
      if (currentStatus === 'proposed') {
        if (newStatus === 'rejected') {
          if ((payload.to as string) !== accountId) {
            return { status: 'rejected', code: 'FORBIDDEN' };
          }
        } else if (newStatus === 'cancelled') {
          if ((payload.from as string) !== accountId) {
            return { status: 'rejected', code: 'FORBIDDEN' };
          }
        } else if (newStatus === 'confirmed') {
          if ((payload.to as string) !== accountId) {
            return { status: 'rejected', code: 'FORBIDDEN' };
          }
          if (newTo !== true || newFrom !== true) {
            return { status: 'rejected', code: 'VALIDATION_FAILED' };
          }
          const occ = payload.occurrence as { routineId: string; date: string };
          const swapId = entityId as string;
          const occResult = await assigneeOf(tx, scopeId, occ.routineId, occ.date, swapId);
          if (!occResult) {
            return { status: 'rejected', code: 'VALIDATION_FAILED' };
          }
          // La versión que cuenta es la de la rutina, no la del relevo.
          const confirmResult = canConfirmSwap(
            payload as any,
            occResult.assignee,
            occResult.version
          );
          if (!confirmResult.ok) {
            return { status: 'rejected', code: 'VALIDATION_FAILED' };
          }
        } else {
          return { status: 'rejected', code: 'VALIDATION_FAILED' };
        }
      } else {
        return { status: 'rejected', code: 'VALIDATION_FAILED' };
      }
    }
  }

  if (current.version !== baseVersion) {
    return { status: 'conflict', current: { version: current.version, data: current.data } };
  }

  const newVersion = current.version + 1;
  await tx.query(
    `UPDATE entities SET data = $1, version = $2 WHERE id = $3`,
    [JSON.stringify(payload), newVersion, entityId]
  );

  await tx.query(
    `INSERT INTO changes (household_id, entity_id, type, version, kind) VALUES ($1, $2, $3, $4, 'upsert')`,
    [scopeId, entityId, entityType, newVersion]
  );

  await tx.query(
    `INSERT INTO receipts (operation_id, account_id, device_id, payload_hash, result) VALUES ($1, $2, $3, $4, $5)`,
    [operationId, accountId, deviceId, payloadHash, JSON.stringify({ status: 'applied', version: newVersion })]
  );

  return { status: 'applied', version: newVersion };
}

async function handleDelete(
  tx: { query: (text: string, params?: unknown[]) => Promise<unknown[]> },
  operation: Operation,
  payloadHash: string,
  accountId: string,
  deviceId: string,
  viewerRole: 'admin' | 'adult' | 'minor'
): Promise<OpResult> {
  const { entityId, baseVersion, operationId, scopeId, entityType } = operation;

  const entityRows = await tx.query(
    // Siempre dentro del hogar de la operación y del mismo tipo: una entidad de otro hogar no existe para esta cuenta.
    `SELECT version, data FROM entities WHERE id = $1 AND household_id = $2 AND type = $3 AND deleted = FALSE`,
    [entityId, scopeId, operation.entityType]
  );
  const entities = entityRows as { version: number; data: Record<string, unknown> }[];

  if (entities.length === 0) {
    return { status: 'rejected', code: 'ENTITY_NOT_FOUND' };
  }

  const current = entities[0];
  const entity = { type: entityType, data: current.data as Record<string, unknown> };
  const viewer = { accountId, role: viewerRole };

  // Access checks BEFORE version check
  if (!canSee(viewer, entity)) {
    return { status: 'rejected', code: 'NOT_FOUND' };
  }
  if (!canWrite(viewer, entity, 'delete')) {
    return { status: 'rejected', code: 'FORBIDDEN' };
  }

  if (current.version !== baseVersion) {
    return { status: 'conflict', current: { version: current.version, data: current.data } };
  }

  const newVersion = current.version + 1;
  await tx.query(
    `UPDATE entities SET deleted = TRUE, version = $2 WHERE id = $1`,
    [entityId, newVersion]
  );

  await tx.query(
    `INSERT INTO changes (household_id, entity_id, type, version, kind) VALUES ($1, $2, $3, $4, 'removed')`,
    [scopeId, entityId, entityType, newVersion]
  );

  await tx.query(
    `INSERT INTO receipts (operation_id, account_id, device_id, payload_hash, result) VALUES ($1, $2, $3, $4, $5)`,
    [operationId, accountId, deviceId, payloadHash, JSON.stringify({ status: 'applied', version: newVersion })]
  );

  return { status: 'applied', version: newVersion };
}

async function handleMarkPurchased(
  tx: { query: (text: string, params?: unknown[]) => Promise<unknown[]> },
  operation: Operation,
  payloadHash: string,
  accountId: string,
  deviceId: string,
  viewerRole: 'admin' | 'adult' | 'minor'
): Promise<OpResult> {
  const { entityId, baseVersion, operationId, scopeId } = operation;

  const entityRows = await tx.query(
    // Siempre dentro del hogar de la operación y del mismo tipo: una entidad de otro hogar no existe para esta cuenta.
    `SELECT version, data FROM entities WHERE id = $1 AND household_id = $2 AND type = $3 AND deleted = FALSE`,
    [entityId, scopeId, operation.entityType]
  );
  const entities = entityRows as { version: number; data: Record<string, unknown> }[];

  if (entities.length === 0) {
    return { status: 'rejected', code: 'ENTITY_NOT_FOUND' };
  }

  const current = entities[0];
  const entity = { type: operation.entityType, data: current.data as Record<string, unknown> };
  const viewer = { accountId, role: viewerRole };

  // Access checks BEFORE version check
  if (!canSee(viewer, entity)) {
    return { status: 'rejected', code: 'NOT_FOUND' };
  }
  if (!canWrite(viewer, entity, 'markPurchased')) {
    return { status: 'rejected', code: 'FORBIDDEN' };
  }

  const data = current.data as { purchased?: boolean };

  // Idempotent exception: already purchased → applied with current version,
  // even if baseVersion is old, without bumping version
  if (data.purchased === true) {
    await tx.query(
      `INSERT INTO receipts (operation_id, account_id, device_id, payload_hash, result) VALUES ($1, $2, $3, $4, $5)`,
      [operationId, accountId, deviceId, payloadHash, JSON.stringify({ status: 'applied', version: current.version })]
    );
    return { status: 'applied', version: current.version };
  }

  // Normal path: check baseVersion matches
  if (current.version !== baseVersion) {
    return { status: 'conflict', current: { version: current.version, data: current.data } };
  }

  const newVersion = current.version + 1;
  await tx.query(
    `UPDATE entities SET data = $1, version = $2 WHERE id = $3`,
    [JSON.stringify({ ...data, purchased: true }), newVersion, entityId]
  );

  await tx.query(
    `INSERT INTO changes (household_id, entity_id, type, version, kind) VALUES ($1, $2, $3, $4, 'upsert')`,
    [scopeId, entityId, operation.entityType, newVersion]
  );

  await tx.query(
    `INSERT INTO receipts (operation_id, account_id, device_id, payload_hash, result) VALUES ($1, $2, $3, $4, $5)`,
    [operationId, accountId, deviceId, payloadHash, JSON.stringify({ status: 'applied', version: newVersion })]
  );

  return { status: 'applied', version: newVersion };
}
