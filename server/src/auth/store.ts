import { randomUUID } from 'node:crypto';
import { sha256Hex, safeEqualHex, randomToken } from './crypto.ts';

/* ── Types ─────────────────────────────────────────────────────────── */

export interface AccountRow {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  passwordHash: string | null;
}

export interface Db {
  query(text: string, params?: unknown[]): Promise<unknown[]>;
  transaction?: <T>(fn: (tx: { query: Db['query'] }) => Promise<T>) => Promise<T>;
}

/* ── Accounts ──────────────────────────────────────────────────────── */

export async function findAccountByEmail(db: Db, email: string): Promise<AccountRow | null> {
  const rows = await db.query(
    'SELECT id, display_name AS name, lower(email) AS email, '
    + '(email_verified_at IS NOT NULL) AS "emailVerified", password_hash AS "passwordHash" '
    + 'FROM credentials c JOIN accounts a ON a.id = c.account_id '
    + 'WHERE lower(c.email) = $1',
    [email.toLowerCase()],
  );
  if (rows.length === 0) return null;
  const r = rows[0] as Record<string, unknown>;
  return {
    id: r.id as string,
    name: r.name as string,
    email: r.email as string,
    emailVerified: Boolean(r.emailVerified),
    passwordHash: r.passwordHash as string | null,
  };
}

export async function findAccountById(db: Db, id: string): Promise<AccountRow | null> {
  const rows = await db.query(
    'SELECT a.id, a.display_name AS name, lower(c.email) AS email, '
    + '(c.email_verified_at IS NOT NULL) AS "emailVerified", c.password_hash AS "passwordHash" '
    + 'FROM accounts a JOIN credentials c ON c.account_id = a.id '
    + 'WHERE a.id = $1',
    [id],
  );
  if (rows.length === 0) return null;
  const r = rows[0] as Record<string, unknown>;
  return {
    id: r.id as string,
    name: r.name as string,
    email: r.email as string,
    emailVerified: Boolean(r.emailVerified),
    passwordHash: r.passwordHash as string | null,
  };
}

export async function createAccount(
  db: Db,
  input: { name: string; email: string; passwordHash: string | null; verified: boolean },
): Promise<AccountRow> {
  const id = randomUUID();
  const email = input.email.toLowerCase();

  if (db.transaction) {
    await db.transaction(async (tx) => {
      await tx.query('INSERT INTO accounts (id, display_name, is_minor) VALUES ($1, $2, $3)', [id, input.name, false]);
      await tx.query(
        'INSERT INTO credentials (account_id, email, email_verified_at, password_hash) VALUES ($1, $2, $3, $4)',
        [id, email, input.verified ? 'now()' : null, input.passwordHash],
      );
    });
  } else {
    await db.query('INSERT INTO accounts (id, display_name, is_minor) VALUES ($1, $2, $3)', [id, input.name, false]);
    await db.query(
      'INSERT INTO credentials (account_id, email, email_verified_at, password_hash) VALUES ($1, $2, $3, $4)',
      [id, email, input.verified ? 'now()' : null, input.passwordHash],
    );
  }

  return { id, name: input.name, email, emailVerified: input.verified, passwordHash: input.passwordHash };
}

export async function setPassword(db: Db, accountId: string, hash: string | null): Promise<void> {
  await db.query('UPDATE credentials SET password_hash = $1 WHERE account_id = $2', [hash, accountId]);
}

export async function markVerified(db: Db, accountId: string): Promise<void> {
  await db.query(
    'UPDATE credentials SET email_verified_at = now() WHERE account_id = $1 AND email_verified_at IS NULL',
    [accountId],
  );
}

/* ── Login / verification codes ────────────────────────────────────── */

export async function saveCode(
  db: Db,
  input: { email: string; purpose: 'login' | 'verify'; codeHash: string; ttlMs: number; pending?: { name: string; passwordHash: string } },
): Promise<void> {
  const expiresAt = new Date(Date.now() + input.ttlMs).toISOString();
  await db.query(
    `UPDATE login_codes SET consumed_at = now() `
    + `WHERE lower(email) = $1 AND purpose = $2 AND consumed_at IS NULL AND expires_at > now()`,
    [input.email.toLowerCase(), input.purpose],
  );
  await db.query(
    'INSERT INTO login_codes (email, purpose, code_hash, expires_at, pending_name, pending_password_hash) VALUES ($1, $2, $3, $4, $5, $6)',
    [input.email.toLowerCase(), input.purpose, input.codeHash, expiresAt, input.pending?.name ?? null, input.pending?.passwordHash ?? null],
  );
}

export type CodeMatch = { pendingName: string | null; pendingPasswordHash: string | null }

/**
 * Comprueba el código vigente más reciente. Cada comprobación gasta un intento en la misma sentencia
 * que lee el código, así que peticiones simultáneas no pueden superar `maxAttempts` (R-0001 F-0002).
 */
export async function checkCode(
  db: Db,
  input: { email: string; purpose: 'login' | 'verify'; codeHash: string; maxAttempts: number },
): Promise<CodeMatch | null> {
  const rows = await db.query(
    'UPDATE login_codes SET attempts = attempts + 1 '
    + 'WHERE id = (SELECT id FROM login_codes WHERE lower(email) = $1 AND purpose = $2 AND consumed_at IS NULL AND expires_at > now() '
    + 'ORDER BY created_at DESC LIMIT 1) AND attempts < $3 '
    + 'RETURNING id, code_hash, pending_name, pending_password_hash',
    [input.email.toLowerCase(), input.purpose, input.maxAttempts],
  );
  if (rows.length === 0) return null;
  const row = rows[0] as Record<string, unknown>;
  if (!safeEqualHex(input.codeHash, row.code_hash as string)) return null;
  // Solo gana una verificación aunque lleguen dos a la vez con el mismo código.
  const used = await db.query('UPDATE login_codes SET consumed_at = now() WHERE id = $1 AND consumed_at IS NULL RETURNING id', [row.id]);
  if (used.length !== 1) return null;
  return { pendingName: (row.pending_name as string | null) ?? null, pendingPasswordHash: (row.pending_password_hash as string | null) ?? null };
}

/* ── Sessions ──────────────────────────────────────────────────────── */

export async function createSession(
  db: Db,
  input: { accountId: string; ttlMs: number; userAgent?: string },
): Promise<{ token: string; expiresAt: Date }> {
  const token = randomToken();
  const tokenHash = sha256Hex(token);
  const expiresAt = new Date(Date.now() + input.ttlMs);

  await db.query(
    'INSERT INTO sessions (account_id, token_hash, expires_at, user_agent) VALUES ($1, $2, $3, $4)',
    [input.accountId, tokenHash, expiresAt.toISOString(), input.userAgent ?? null],
  );

  return { token, expiresAt };
}

export async function findSession(db: Db, token: string): Promise<{ sessionId: string; accountId: string; expiresAt: Date } | null> {
  const hash = sha256Hex(token);
  const rows = await db.query(
    'SELECT id AS "sessionId", account_id AS "accountId", expires_at AS "expiresAt" FROM sessions '
    + "WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > now() AND created_at > now() - interval '90 days'",
    [hash],
  );
  if (rows.length === 0) return null;
  const r = rows[0] as Record<string, unknown>;
  return {
    sessionId: r.sessionId as string,
    accountId: r.accountId as string,
    expiresAt: new Date(r.expiresAt as string),
  };
}

export async function touchSession(db: Db, sessionId: string, ttlMs: number): Promise<Date> {
  const now = 'now()';
  const newExpires = `(${now} + ($1 || ' milliseconds')::interval)`;
  await db.query(
    'UPDATE sessions SET last_seen_at = ' + now + ', expires_at = ' + newExpires + ' WHERE id = $2',
    [ttlMs, sessionId],
  );
  const expiresAt = new Date(Date.now() + ttlMs);
  return expiresAt;
}

export async function revokeSession(db: Db, token: string): Promise<void> {
  const hash = sha256Hex(token);
  await db.query('UPDATE sessions SET revoked_at = now() WHERE token_hash = $1', [hash]);
}

export async function revokeAllSessions(db: Db, accountId: string, exceptSessionId?: string): Promise<void> {
  if (exceptSessionId) {
    await db.query(
      'UPDATE sessions SET revoked_at = now() WHERE account_id = $1 AND id != $2',
      [accountId, exceptSessionId],
    );
  } else {
    await db.query('UPDATE sessions SET revoked_at = now() WHERE account_id = $1', [accountId]);
  }
}

/* ── Password resets ───────────────────────────────────────────────── */

export async function createReset(db: Db, accountId: string, ttlMs: number): Promise<string> {
  const token = randomToken();
  const tokenHash = sha256Hex(token);
  const expiresAt = new Date(Date.now() + ttlMs);

  // Solo vale el último enlace pedido.
  await db.query('UPDATE password_resets SET used_at = now() WHERE account_id = $1 AND used_at IS NULL', [accountId]);
  await db.query(
    'INSERT INTO password_resets (token_hash, account_id, expires_at) VALUES ($1, $2, $3)',
    [tokenHash, accountId, expiresAt.toISOString()],
  );

  return token;
}

export async function consumeReset(db: Db, token: string): Promise<string | null> {
  const hash = sha256Hex(token);
  // Consumo atómico: el mismo enlace solo vale una vez aunque lleguen dos peticiones a la vez.
  const rows = await db.query(
    'UPDATE password_resets SET used_at = now() '
    + 'WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now() RETURNING account_id',
    [hash],
  );
  if (rows.length === 0) return null;
  return (rows[0] as Record<string, unknown>).account_id as string;
}

/* ── OAuth identities ──────────────────────────────────────────────── */

export async function linkIdentity(
  db: Db,
  provider: 'google' | 'apple',
  subject: string,
  accountId: string,
): Promise<void> {
  await db.query(
    'INSERT INTO oauth_identities (provider, subject, account_id) VALUES ($1, $2, $3) '
    + 'ON CONFLICT (provider, subject) DO UPDATE SET account_id = $3',
    [provider, subject, accountId],
  );
}

export async function findIdentity(
  db: Db,
  provider: 'google' | 'apple',
  subject: string,
): Promise<string | null> {
  const rows = await db.query(
    'SELECT account_id FROM oauth_identities WHERE provider = $1 AND subject = $2',
    [provider, subject],
  );
  if (rows.length === 0) return null;
  return (rows[0] as Record<string, unknown>).account_id as string;
}
