import { randomToken, sha256Hex } from '../auth/crypto.ts';

type Db = {
  query: (text: string, params?: unknown[]) => Promise<unknown[]>;
  transaction?: <T>(fn: (tx: { query: Db['query'] }) => Promise<T>) => Promise<T>;
};

export type Role = 'admin' | 'adult' | 'minor';

/* ── 1. createHousehold ─────────────────────────────────────────────── */

export async function createHousehold(
  db: Db,
  { accountId, name }: { accountId: string; name: string },
): Promise<{ id: string; name: string }> {
  const fn: (tx: { query: Db['query'] }) => Promise<{ id: string; name: string }> = async (tx) => {
    const [household] = await tx.query(
      "INSERT INTO households (id, name, created_by, created_at) VALUES (gen_random_uuid(), $1, $2, now()) RETURNING id, name",
      [name, accountId],
    ) as { id: string; name: string }[];

    await tx.query(
      "INSERT INTO memberships (account_id, household_id, role) VALUES ($1, $2, 'admin')",
      [accountId, household.id],
    );

    return household;
  };

  if (db.transaction) {
    return db.transaction(fn);
  }
  return fn({ query: db.query });
}

/* ── 2. countCreatedBy ──────────────────────────────────────────────── */

export async function countCreatedBy(db: Db, accountId: string): Promise<number> {
  const [row] = await db.query(
    "SELECT COUNT(*) AS cnt FROM households WHERE created_by = $1",
    [accountId],
  ) as { cnt: number }[];
  return row.cnt;
}

/* ── 3. roleIn ──────────────────────────────────────────────────────── */

export async function roleIn(db: Db, accountId: string, householdId: string): Promise<Role | null> {
  const [row] = await db.query(
    "SELECT role FROM memberships WHERE account_id = $1 AND household_id = $2",
    [accountId, householdId],
  ) as { role: Role }[];
  return row?.role ?? null;
}

/* ── 4. listMembers ─────────────────────────────────────────────────── */

export async function listMembers(db: Db, householdId: string): Promise<{ accountId: string; name: string; username: string | null; kinship: string | null; role: Role }[]> {
  const rows = await db.query(
    `SELECT m.account_id, a.display_name AS name, a.username, m.kinship, m.role
     FROM memberships m
     JOIN accounts a ON a.id = m.account_id
     WHERE m.household_id = $1
     ORDER BY a.display_name`,
    [householdId],
  ) as { account_id: string; name: string; username: string | null; kinship: string | null; role: Role }[];
  return rows.map(r => ({ accountId: r.account_id, name: r.name, username: r.username, kinship: r.kinship, role: r.role }));
}

/* ── 5. renameHousehold ─────────────────────────────────────────────── */

export async function renameHousehold(
  db: Db,
  householdId: string,
  name: string,
): Promise<{ id: string; name: string }> {
  const [row] = await db.query(
    "UPDATE households SET name = $2 WHERE id = $1 RETURNING id, name",
    [householdId, name],
  ) as { id: string; name: string }[];
  if (!row) throw new Error('Household not found');
  return row;
}

/* ── 6. createInvitation ────────────────────────────────────────────── */

export async function createInvitation(
  db: Db,
  { householdId, role, createdBy, ttlMs }: { householdId: string; role: Role; createdBy: string; ttlMs: number },
): Promise<{ id: string; token: string; role: Role; expiresAt: Date }> {
  const token = randomToken();
  const tokenHash = sha256Hex(token);
  const expiresAt = new Date(Date.now() + ttlMs);

  const [row] = await db.query(
    `INSERT INTO invitations (id, household_id, role, token_hash, created_by, created_at, expires_at)
     VALUES (gen_random_uuid(), $1, $2, $3, $4, now(), $5)
     RETURNING id, role, expires_at`,
    [householdId, role, tokenHash, createdBy, expiresAt],
  ) as { id: string; role: Role; expires_at: Date }[];

  return { id: row.id, token, role: row.role, expiresAt: row.expires_at };
}

/* ── 7. countInvitationsSince ───────────────────────────────────────── */

export async function countInvitationsSince(db: Db, householdId: string, since: Date): Promise<number> {
  const [row] = await db.query(
    "SELECT COUNT(*) AS cnt FROM invitations WHERE household_id = $1 AND created_at >= $2",
    [householdId, since],
  ) as { cnt: number }[];
  return row.cnt;
}

/* ── 8. listInvitations ─────────────────────────────────────────────── */

export async function listInvitations(db: Db, householdId: string): Promise<{ id: string; kind: string; role: string; expiresAt: Date; createdBy: string }[]> {
  const rows = await db.query(
    `SELECT id, kind, role, expires_at, created_by
     FROM invitations
     WHERE household_id = $1
       AND accepted_at IS NULL
       AND revoked_at IS NULL
       AND expires_at > now()
     ORDER BY expires_at DESC`,
    [householdId],
  ) as { id: string; kind: string; role: string; expires_at: Date; created_by: string }[];

  return rows.map(r => ({ id: r.id, kind: r.kind, role: r.role, expiresAt: r.expires_at, createdBy: r.created_by }));
}

/* ── 9. revokeInvitation ────────────────────────────────────────────── */

export async function revokeInvitation(db: Db, householdId: string, invitationId: string): Promise<boolean> {
  const [row] = await db.query(
    `UPDATE invitations
     SET revoked_at = now()
     WHERE id = $1 AND household_id = $2 AND accepted_at IS NULL AND revoked_at IS NULL
     RETURNING id`,
    [invitationId, householdId],
  ) as { id: string }[];

  return row !== null && row.id != null;
}

/* ── 10. previewInvitation ──────────────────────────────────────────── */

export async function previewInvitation(db: Db, token: string): Promise<{ householdId: string; householdName: string; invitedBy: string; role: string } | null> {
  const tokenHash = sha256Hex(token);

  const [row] = await db.query(
    `SELECT h.id AS household_id, h.name AS household_name, a.display_name AS invited_by, i.role
     FROM invitations i
     JOIN households h ON h.id = i.household_id
     JOIN accounts a ON a.id = i.created_by
     WHERE i.token_hash = $1
       AND i.kind = 'link'
       AND i.accepted_at IS NULL
       AND i.revoked_at IS NULL
       AND i.expires_at > now()`,
    [tokenHash],
  ) as { household_id: string; household_name: string; invited_by: string; role: string }[];

  if (!row) return null;
  return { householdId: row.household_id, householdName: row.household_name, invitedBy: row.invited_by, role: row.role };
}

/* ── 11. acceptInvitation ───────────────────────────────────────────── */

export async function acceptInvitation(
  db: Db,
  { token, accountId, kinship = null, forceMinor = false }: { token: string; accountId: string; kinship?: string | null; forceMinor?: boolean },
): Promise<
  | { ok: true; household: { id: string; name: string }; role: string }
  | { ok: false; reason: 'INVALID' | 'ALREADY_MEMBER' }
> {
  const tokenHash = sha256Hex(token);
  return inTx(db, async (tx) => {
    const [invitation] = await tx.query(
      "SELECT household_id FROM invitations WHERE token_hash = $1 AND kind = 'link' AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at > now()",
      [tokenHash],
    ) as { household_id: string }[];
    if (!invitation) return { ok: false, reason: 'INVALID' } as const;

    // Ya es miembro de ese hogar: no se gasta la invitación (puede usarla otra persona).
    const already = await tx.query(
      'SELECT 1 FROM memberships WHERE account_id = $1 AND household_id = $2',
      [accountId, invitation.household_id],
    );
    if (already.length > 0) return { ok: false, reason: 'ALREADY_MEMBER' } as const;

    // Consumo atómico: si dos personas aceptan a la vez, solo una obtiene la fila.
    const [row] = await tx.query(
      `UPDATE invitations SET accepted_by = $2, accepted_at = now()
       WHERE token_hash = $1 AND kind = 'link' AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at > now()
       RETURNING household_id, role`,
      [tokenHash, accountId],
    ) as { household_id: string; role: string }[];
    if (!row) return { ok: false, reason: 'INVALID' } as const;

    const role = forceMinor ? 'minor' : row.role;
    await tx.query('INSERT INTO memberships (account_id, household_id, role, kinship) VALUES ($1, $2, $3, $4)', [accountId, row.household_id, role, kinship]);
    const [household] = await tx.query('SELECT name FROM households WHERE id = $1', [row.household_id]) as { name: string }[];
    return { ok: true, household: { id: row.household_id, name: household.name }, role } as const;
  });
}

/* ── 12. setRole ────────────────────────────────────────────────────── */

export async function setRole(
  db: Db,
  householdId: string,
  accountId: string,
  role: Role,
): Promise<'OK' | 'NOT_FOUND' | 'LAST_ADMIN'> {
  return inTx(db, async (tx) => {
    const roles = await lockRoles(tx, householdId);
    const current = roles.get(accountId);
    if (!current) return 'NOT_FOUND';
    if (current === 'admin' && role !== 'admin' && adminCount(roles) <= 1) return 'LAST_ADMIN';
    await tx.query('UPDATE memberships SET role = $3 WHERE account_id = $1 AND household_id = $2', [accountId, householdId, role]);
    return 'OK';
  });
}

/* ── 13. removeMember ───────────────────────────────────────────────── */

export async function removeMember(
  db: Db,
  householdId: string,
  accountId: string,
): Promise<'OK' | 'NOT_FOUND' | 'LAST_ADMIN'> {
  return inTx(db, async (tx) => {
    const roles = await lockRoles(tx, householdId);
    const current = roles.get(accountId);
    if (!current) return 'NOT_FOUND';
    if (current === 'admin' && adminCount(roles) <= 1) return 'LAST_ADMIN';
    await tx.query('DELETE FROM memberships WHERE account_id = $1 AND household_id = $2', [accountId, householdId]);
    return 'OK';
  });
}

type Tx = { query: Db['query'] };
function inTx<T>(db: Db, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return db.transaction ? db.transaction(fn) : fn({ query: db.query });
}
/** Bloquea las membresías del hogar hasta el final de la transacción: dos admins no pueden degradarse a la vez y dejarlo sin admin. */
async function lockRoles(tx: Tx, householdId: string): Promise<Map<string, Role>> {
  const rows = await tx.query('SELECT account_id, role FROM memberships WHERE household_id = $1 FOR UPDATE', [householdId]) as { account_id: string; role: Role }[];
  return new Map(rows.map((r) => [r.account_id, r.role]));
}
const adminCount = (roles: Map<string, Role>) => [...roles.values()].filter((r) => r === 'admin').length;
