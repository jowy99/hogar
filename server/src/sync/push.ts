import { createHash } from 'node:crypto';
import type { DB } from '../app.ts';
import { canSee, canWrite } from '../access.ts';
import { validator } from '../schemas.ts';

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
      // Check write permission before creating
      if (!canWrite(viewer, { type: entityType, data: payload as Record<string, unknown> }, 'create')) {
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

      const existing = await tx.query(
        `SELECT id FROM entities WHERE id = $1 AND deleted = FALSE`,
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

  // Access checks BEFORE version check
  if (!canSee(viewer, entity)) {
    return { status: 'rejected', code: 'NOT_FOUND' };
  }
  if (!canWrite(viewer, entity, 'update')) {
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
