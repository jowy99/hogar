import type { DB } from '../app.ts';
import type { Role } from '../access.ts';
import { canSee } from '../access.ts';
import { validator } from '../schemas.ts';

interface CursorPayload {
  a: string; // accountId
  d: string; // deviceId
  s: number; // seq
  h?: string; // hogar con el que se emitió
  r?: string; // rol con el que se emitió
}

/** Cursor opaco: base64url de {"a","d","s","h","r"}. */
function encodeCursor(payload: CursorPayload): string {
  const json = JSON.stringify({ a: payload.a, d: payload.d, s: payload.s, h: payload.h, r: payload.r });
  return Buffer.from(json).toString('base64url');
}

/** Decodifica el cursor; null si no es válido. */
function decodeCursor(cursor: string): CursorPayload | null {
  try {
    const json = Buffer.from(cursor, 'base64url').toString('utf8');
    const parsed = JSON.parse(json) as CursorPayload;
    if (typeof parsed.a !== 'string' || typeof parsed.d !== 'string' || typeof parsed.s !== 'number') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export interface PullResponse {
  changes: Array<{
    entityType: string;
    entityId: string;
    version: number;
    data: Record<string, unknown>;
  }>;
  removed: Array<{
    entityType: string;
    entityId: string;
    reason: 'deleted' | 'revoked';
  }>;
  cursor: string;
  cursorExpired: boolean;
}

/**
 * Construye la respuesta de pull.
 *
 * @param minRetainedSeq — si s < este valor, se considera cursor caducado.
 */
export async function getPull(
  db: DB,
  householdId: string,
  deviceId: string,
  accountId: string,
  viewerRole: Role,
  cursorStr: string | null,
  minRetainedSeq: number,
): Promise<PullResponse> {
  const validate = validator('pull-response.json');

  const viewer = { accountId, role: viewerRole };

  // ── Sin cursor: copia inicial ────────────────────────────────────────
  if (cursorStr === null) {
    return await fullCopy(db, householdId, deviceId, accountId, viewer, minRetainedSeq);
  }

  // ── Cursor inválido ──────────────────────────────────────────────────
  const cursor = decodeCursor(cursorStr);
  if (!cursor) {
    // Llamado desde la ruta: ya devuelve 400. Aquí devolvemos un objeto
    // que la ruta usará para responder 400.
    throw new Error('VALIDATION_FAILED');
  }

  // ── Cursor caducado ──────────────────────────────────────────────────
  // También si cambió el rol (S-05) o el cursor es de otro hogar: lo que se ve por rol puede ser
  // distinto, y sin un cambio en la entidad el incremental no lo retiraría. La copia completa sí.
  if (cursor.s < minRetainedSeq || cursor.r !== viewerRole || cursor.h !== householdId) {
    return await fullCopy(db, householdId, deviceId, accountId, viewer, minRetainedSeq, true);
  }

  // ── Incremental ──────────────────────────────────────────────────────
  return await incrementalPull(db, householdId, deviceId, accountId, viewer, cursor);
}

async function fullCopy(
  db: DB,
  householdId: string,
  deviceId: string,
  accountId: string,
  viewer: { accountId: string; role: Role },
  minRetainedSeq: number,
  cursorExpired = false,
): Promise<PullResponse> {
  // El cursor se fija ANTES de leer las entidades: un cambio que llegue durante la lectura
  // se reenvía en el siguiente pull (inocuo) en vez de quedar detrás del cursor y perderse.
  const maxSeqRows = await db.query(
    `SELECT MAX(seq) as max_seq FROM changes WHERE household_id = $1`,
    [householdId],
  );
  const maxSeq = (maxSeqRows as { max_seq: number | null }[])[0].max_seq ?? 0;

  const entityRows = await db.query(
    `SELECT id, type, version, data FROM entities WHERE household_id = $1 AND deleted = FALSE`,
    [householdId],
  );
  const entities = entityRows as {
    id: string;
    type: string;
    version: number;
    data: Record<string, unknown>;
  }[];

  const changes: PullResponse['changes'] = [];
  for (const entity of entities) {
    const entityObj = { type: entity.type, data: entity.data };
    if (canSee(viewer, entityObj)) {
      changes.push({
        entityType: entity.type,
        entityId: entity.id,
        version: entity.version,
        data: entity.data,
      });
    }
  }

  return {
    changes,
    removed: [],
    cursor: encodeCursor({ a: accountId, d: deviceId, s: maxSeq, h: householdId, r: viewer.role }),
    cursorExpired,
  };
}

async function incrementalPull(
  db: DB,
  householdId: string,
  deviceId: string,
  accountId: string,
  viewer: { accountId: string; role: Role },
  cursor: CursorPayload,
): Promise<PullResponse> {
  const changeRows = await db.query(
    `SELECT c.seq, c.entity_id, c.type, c.version, c.kind, e.deleted, e.data
     FROM changes c
     JOIN entities e ON e.id = c.entity_id
     WHERE c.household_id = $1 AND c.seq > $2
     ORDER BY c.seq ASC`,
    [householdId, cursor.s],
  );

  const rows = changeRows as {
    seq: number;
    entity_id: string;
    type: string;
    version: number;
    kind: string;
    deleted: boolean;
    data: Record<string, unknown>;
  }[];

  // Deduplicate by entity: last row (highest seq) wins
  const byEntity = new Map<string, typeof rows[0]>();
  for (const row of rows) {
    byEntity.set(row.entity_id, row);
  }

  const resultChanges: PullResponse['changes'] = [];
  const resultRemoved: PullResponse['removed'] = [];

  for (const [entityId, row] of byEntity) {
    if (row.kind === 'removed') {
      resultRemoved.push({ entityType: row.type, entityId, reason: 'deleted' });
      continue;
    }

    const entityObj = { type: row.type, data: row.data };
    const visible = canSee(viewer, entityObj);

    if (visible) {
      resultChanges.push({
        entityType: row.type,
        entityId,
        version: row.version,
        data: row.data,
      });
    } else {
      // Entity exists but no longer visible → revoked
      resultRemoved.push({ entityType: row.type, entityId, reason: 'revoked' });
    }
  }

  // El cursor es el último cambio leído, no un MAX(seq) posterior: un cambio insertado
  // entre ambas consultas quedaría detrás del cursor y este dispositivo no lo recibiría.
  const maxSeq = rows.reduce((m, r) => Math.max(m, Number(r.seq)), cursor.s);

  return {
    changes: resultChanges,
    removed: resultRemoved,
    cursor: encodeCursor({ a: accountId, d: deviceId, s: maxSeq, h: householdId, r: viewer.role }),
    cursorExpired: false,
  };
}
