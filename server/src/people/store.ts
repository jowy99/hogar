/** @usuario, edad declarada, preferencias, códigos, solicitudes y avisos (CON-08). */
import { randomInt } from 'node:crypto'
import { sha256Hex } from '../auth/crypto.ts'

export type Query = (text: string, params?: unknown[]) => Promise<unknown[]>
export type Db = { query: Query; transaction?: <T>(fn: (tx: { query: Query }) => Promise<T>) => Promise<T> }
export type Tx = { query: Query }

export const inTx = <T>(db: Db, fn: (tx: Tx) => Promise<T>): Promise<T> => (db.transaction ? db.transaction(fn) : fn({ query: db.query }))

/* ── @usuario ───────────────────────────────────────────────────────── */

export const USERNAME_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000
const HOLD_DAYS = 90
const RESERVED = new Set(['admin', 'administrador', 'soporte', 'ayuda', 'organizador', 'hogar', 'sistema', 'root', 'api', 'null', 'undefined', 'me', 'yo', 'todos'])

export const normalizeUsername = (v: unknown): string => (typeof v === 'string' ? v.trim().replace(/^@/, '').toLowerCase() : '')
/** 3-20 caracteres: empieza por letra; letras sin acento, cifras y guion bajo. */
export const usernameOk = (u: string): boolean => /^[a-z][a-z0-9_]{2,19}$/.test(u) && !RESERVED.has(u)

/** Libre si nadie lo usa y no está reservado por otra cuenta que lo soltó hace poco. */
export async function usernameFree(q: Tx, username: string, accountId: string): Promise<boolean> {
  const rows = await q.query(
    `SELECT 1 FROM accounts WHERE username = $1 AND id <> $2
     UNION ALL
     SELECT 1 FROM username_history WHERE username = $1 AND account_id <> $2 AND released_at > now() - make_interval(days => $3)`,
    [username, accountId, HOLD_DAYS],
  )
  return rows.length === 0
}

const isUnique = (e: unknown) => (e as { code?: string })?.code === '23505'

export interface Profile {
  id: string
  displayName: string
  username: string | null
  usernameChangedAt: Date | null
  ageBand: 'adult' | 'teen' | null
  isMinor: boolean
  preferences: Record<string, unknown>
}

export async function profileOf(q: Tx, accountId: string): Promise<Profile | null> {
  const [r] = (await q.query(
    'SELECT id, display_name, username, username_changed_at, age_band, is_minor, preferences FROM accounts WHERE id = $1',
    [accountId],
  )) as { id: string; display_name: string; username: string | null; username_changed_at: Date | null; age_band: Profile['ageBand']; is_minor: boolean; preferences: Record<string, unknown> }[]
  return r ? { id: r.id, displayName: r.display_name, username: r.username, usernameChangedAt: r.username_changed_at, ageBand: r.age_band, isMinor: r.is_minor, preferences: r.preferences ?? {} } : null
}

export type UsernameResult = 'OK' | 'TAKEN' | 'COOLDOWN' | 'ALREADY_COMPLETE'

/** Primer @usuario y edad declarada. La edad no se puede cambiar después. */
export async function completeProfile(db: Db, accountId: string, username: string, ageBand: 'adult' | 'teen'): Promise<UsernameResult> {
  try {
    return await inTx(db, async (tx) => {
      if (!(await usernameFree(tx, username, accountId))) return 'TAKEN'
      const rows = await tx.query(
        'UPDATE accounts SET username = $2, age_band = $3, is_minor = $4 WHERE id = $1 AND username IS NULL AND age_band IS NULL RETURNING id',
        [accountId, username, ageBand, ageBand === 'teen'],
      )
      return rows.length === 1 ? 'OK' : 'ALREADY_COMPLETE'
    })
  } catch (e) {
    if (isUnique(e)) return 'TAKEN'
    throw e
  }
}

export async function changeUsername(db: Db, accountId: string, username: string, now = Date.now()): Promise<UsernameResult> {
  try {
    return await inTx(db, async (tx) => {
      const [cur] = (await tx.query('SELECT username, username_changed_at FROM accounts WHERE id = $1 FOR UPDATE', [accountId])) as { username: string | null; username_changed_at: Date | null }[]
      if (!cur?.username) return 'ALREADY_COMPLETE'
      if (cur.username === username) return 'OK'
      if (cur.username_changed_at && now - cur.username_changed_at.getTime() < USERNAME_COOLDOWN_MS) return 'COOLDOWN'
      if (!(await usernameFree(tx, username, accountId))) return 'TAKEN'
      // Si recupera uno suyo, deja de estar en el historial.
      await tx.query('DELETE FROM username_history WHERE username = $1', [username])
      await tx.query(
        `INSERT INTO username_history (username, account_id) VALUES ($1, $2)
         ON CONFLICT (username) DO UPDATE SET account_id = $2, released_at = now()`,
        [cur.username, accountId],
      )
      await tx.query('UPDATE accounts SET username = $2, username_changed_at = now() WHERE id = $1', [accountId, username])
      return 'OK'
    })
  } catch (e) {
    if (isUnique(e)) return 'TAKEN'
    throw e
  }
}

export async function mergePreferences(q: Tx, accountId: string, patch: Record<string, unknown>): Promise<Record<string, unknown>> {
  const [r] = (await q.query('UPDATE accounts SET preferences = preferences || $2::jsonb WHERE id = $1 RETURNING preferences', [accountId, JSON.stringify(patch)])) as { preferences: Record<string, unknown> }[]
  return r.preferences
}

/* ── Parentesco ─────────────────────────────────────────────────────── */

export const KINSHIPS = ['partner', 'parent', 'child', 'grandparent', 'relative', 'flatmate', 'other'] as const
export type Kinship = (typeof KINSHIPS)[number]
export const kinshipOk = (v: unknown): v is Kinship => KINSHIPS.includes(v as Kinship)

/* ── Códigos de hogar ───────────────────────────────────────────────── */

// Sin 0/O, 1/I/L ni U: se dictan y teclean sin confusiones. 30^12 ≈ 2^59.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ'
const CODE_LEN = 12
export const CODE_TTL_MS = 48 * 60 * 60 * 1000

export const generateJoinCode = (): string => Array.from({ length: CODE_LEN }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')
export const formatCode = (c: string): string => c.replace(/(.{4})(?=.)/g, '$1-')
/** Acepta minúsculas, espacios y guiones. Cadena vacía si no tiene forma de código. */
export function normalizeCode(v: unknown): string {
  if (typeof v !== 'string' || v.length > 40) return ''
  const c = v.toUpperCase().replace(/[\s-]/g, '')
  return c.length === CODE_LEN && [...c].every((x) => ALPHABET.includes(x)) ? c : ''
}

export async function createCode(q: Tx, householdId: string, createdBy: string): Promise<{ id: string; code: string; expiresAt: Date }> {
  const code = generateJoinCode()
  const [r] = (await q.query(
    `INSERT INTO invitations (household_id, role, token_hash, created_by, expires_at, kind)
     VALUES ($1, 'adult', $2, $3, $4, 'code') RETURNING id, expires_at`,
    [householdId, sha256Hex(`code:${code}`), createdBy, new Date(Date.now() + CODE_TTL_MS)],
  )) as { id: string; expires_at: Date }[]
  return { id: r.id, code: formatCode(code), expiresAt: r.expires_at }
}

/* ── Solicitudes de entrada ─────────────────────────────────────────── */

const REQUEST_TTL_MS = 14 * 24 * 60 * 60 * 1000

export type RequestResult =
  | { ok: true; id: string; householdId: string }
  | { ok: false; reason: 'INVALID' | 'ALREADY_MEMBER' | 'ALREADY_REQUESTED' }

/** Gasta el código y crea la solicitud, todo o nada. No da acceso a nada. */
export async function requestJoin(db: Db, input: { code: string; accountId: string; kinship: Kinship; role: 'adult' | 'minor' }): Promise<RequestResult> {
  const hash = sha256Hex(`code:${input.code}`)
  try {
    return await inTx<RequestResult>(db, async (tx) => {
      const valid = `token_hash = $1 AND kind = 'code' AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at > now()`
      const [inv] = (await tx.query(`SELECT id, household_id FROM invitations WHERE ${valid}`, [hash])) as { id: string; household_id: string }[]
      if (!inv) return { ok: false, reason: 'INVALID' }
      // Estos dos casos no gastan el código: lo puede usar otra persona.
      if ((await tx.query('SELECT 1 FROM memberships WHERE account_id = $1 AND household_id = $2', [input.accountId, inv.household_id])).length) return { ok: false, reason: 'ALREADY_MEMBER' }
      await tx.query(`UPDATE join_requests SET status = 'cancelled' WHERE account_id = $1 AND household_id = $2 AND status = 'pending' AND expires_at <= now()`, [input.accountId, inv.household_id])
      if ((await tx.query(`SELECT 1 FROM join_requests WHERE account_id = $1 AND household_id = $2 AND status = 'pending'`, [input.accountId, inv.household_id])).length) return { ok: false, reason: 'ALREADY_REQUESTED' }
      const used = await tx.query(`UPDATE invitations SET accepted_by = $2, accepted_at = now() WHERE ${valid} RETURNING id`, [hash, input.accountId])
      if (used.length !== 1) return { ok: false, reason: 'INVALID' }
      const [r] = (await tx.query(
        `INSERT INTO join_requests (household_id, account_id, invitation_id, kinship, proposed_role, expires_at) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [inv.household_id, input.accountId, inv.id, input.kinship, input.role, new Date(Date.now() + REQUEST_TTL_MS)],
      )) as { id: string }[]
      return { ok: true, id: r.id, householdId: inv.household_id }
    })
  } catch (e) {
    if (isUnique(e)) return { ok: false, reason: 'ALREADY_REQUESTED' }
    throw e
  }
}

export async function pendingRequests(q: Tx, householdId: string) {
  const rows = (await q.query(
    `SELECT r.id, r.kinship, r.proposed_role, r.created_at, a.id AS account_id, a.display_name, a.username, a.is_minor
     FROM join_requests r JOIN accounts a ON a.id = r.account_id
     WHERE r.household_id = $1 AND r.status = 'pending' AND r.expires_at > now() ORDER BY r.created_at`,
    [householdId],
  )) as { id: string; kinship: string; proposed_role: string; created_at: Date; account_id: string; display_name: string; username: string | null; is_minor: boolean }[]
  return rows.map((r) => ({ id: r.id, accountId: r.account_id, name: r.display_name, username: r.username, isMinor: r.is_minor, kinship: r.kinship, proposedRole: r.proposed_role, createdAt: r.created_at.toISOString() }))
}

/** Solicitudes propias. El nombre del hogar solo se revela si la han aceptado. */
export async function myRequests(q: Tx, accountId: string) {
  const rows = (await q.query(
    `SELECT r.id, r.created_at, r.household_id, h.name,
       CASE WHEN r.status = 'pending' AND r.expires_at <= now() THEN 'expired' ELSE r.status END AS status
     FROM join_requests r JOIN households h ON h.id = r.household_id
     WHERE r.account_id = $1 AND r.status <> 'cancelled' ORDER BY r.created_at DESC LIMIT 10`,
    [accountId],
  )) as { id: string; created_at: Date; household_id: string; name: string; status: string }[]
  return rows.map((r) => ({ id: r.id, status: r.status, createdAt: r.created_at.toISOString(), household: r.status === 'accepted' ? { id: r.household_id, name: r.name } : null }))
}

export async function cancelRequest(q: Tx, accountId: string, id: string): Promise<boolean> {
  return (await q.query(`UPDATE join_requests SET status = 'cancelled' WHERE id = $1 AND account_id = $2 AND status = 'pending' RETURNING id`, [id, accountId])).length === 1
}

export type DecideResult = { ok: true; accountId: string } | { ok: false; reason: 'NOT_FOUND' | 'MINOR_ROLE' }

export async function decideRequest(db: Db, input: { householdId: string; requestId: string; adminId: string; accept: boolean; role?: 'adult' | 'minor' }): Promise<DecideResult> {
  return inTx<DecideResult>(db, async (tx) => {
    const [r] = (await tx.query(
      `SELECT r.account_id, r.kinship, a.is_minor FROM join_requests r JOIN accounts a ON a.id = r.account_id
       WHERE r.id = $1 AND r.household_id = $2 AND r.status = 'pending' AND r.expires_at > now() FOR UPDATE OF r`,
      [input.requestId, input.householdId],
    )) as { account_id: string; kinship: string; is_minor: boolean }[]
    if (!r) return { ok: false, reason: 'NOT_FOUND' }
    if (input.accept && r.is_minor && input.role !== 'minor') return { ok: false, reason: 'MINOR_ROLE' }
    await tx.query(`UPDATE join_requests SET status = $2, decided_by = $3, decided_at = now() WHERE id = $1`, [input.requestId, input.accept ? 'accepted' : 'rejected', input.adminId])
    if (input.accept) {
      await tx.query(
        'INSERT INTO memberships (account_id, household_id, role, kinship) VALUES ($1, $2, $3, $4) ON CONFLICT (account_id, household_id) DO NOTHING',
        [r.account_id, input.householdId, input.role, r.kinship],
      )
    }
    return { ok: true, accountId: r.account_id }
  })
}

/* ── Avisos ─────────────────────────────────────────────────────────── */

export type NoticeKind = 'join_request' | 'joined' | 'request_accepted' | 'request_rejected'

export async function addNotice(q: Tx, accountId: string, householdId: string, kind: NoticeKind, data: Record<string, unknown>): Promise<void> {
  await q.query('INSERT INTO notifications (account_id, household_id, kind, data) VALUES ($1, $2, $3, $4)', [accountId, householdId, kind, JSON.stringify(data)])
}

/** Últimos avisos. Los de un hogar al que ya no se pertenece solo se ven si hablan de la propia solicitud. */
export async function notices(q: Tx, accountId: string) {
  const rows = (await q.query(
    `SELECT n.id, n.kind, n.data, n.created_at, n.read_at, n.household_id FROM notifications n
     WHERE n.account_id = $1 AND (n.kind = 'request_rejected' OR EXISTS (SELECT 1 FROM memberships m WHERE m.account_id = n.account_id AND m.household_id = n.household_id))
     ORDER BY n.created_at DESC LIMIT 30`,
    [accountId],
  )) as { id: string; kind: NoticeKind; data: Record<string, unknown>; created_at: Date; read_at: Date | null; household_id: string }[]
  return rows.map((r) => ({ id: r.id, kind: r.kind, data: r.data, householdId: r.kind === 'request_rejected' ? null : r.household_id, createdAt: r.created_at.toISOString(), read: r.read_at !== null }))
}

export async function markNoticesRead(q: Tx, accountId: string): Promise<void> {
  await q.query('UPDATE notifications SET read_at = now() WHERE account_id = $1 AND read_at IS NULL', [accountId])
}

/** Administradores del hogar con su correo verificado, para avisarles. */
export async function adminsOf(q: Tx, householdId: string): Promise<{ id: string; email: string | null }[]> {
  return (await q.query(
    `SELECT m.account_id AS id, CASE WHEN c.email_verified_at IS NULL THEN NULL ELSE c.email END AS email
     FROM memberships m LEFT JOIN credentials c ON c.account_id = m.account_id
     WHERE m.household_id = $1 AND m.role = 'admin'`,
    [householdId],
  )) as { id: string; email: string | null }[]
}

/* ── Push ───────────────────────────────────────────────────────────── */

export async function savePush(q: Tx, accountId: string, endpoint: string): Promise<void> {
  await q.query('INSERT INTO push_subscriptions (endpoint, account_id) VALUES ($1, $2) ON CONFLICT (endpoint) DO UPDATE SET account_id = $2', [endpoint, accountId])
  // Como mucho 10 dispositivos por cuenta: se queda con los más recientes.
  await q.query(`DELETE FROM push_subscriptions WHERE account_id = $1 AND endpoint NOT IN (SELECT endpoint FROM push_subscriptions WHERE account_id = $1 ORDER BY created_at DESC LIMIT 10)`, [accountId])
}
export async function removePush(q: Tx, accountId: string, endpoint: string): Promise<void> {
  await q.query('DELETE FROM push_subscriptions WHERE endpoint = $1 AND account_id = $2', [endpoint, accountId])
}
export async function pushEndpoints(q: Tx, accountIds: string[]): Promise<string[]> {
  if (accountIds.length === 0) return []
  const rows = (await q.query('SELECT endpoint FROM push_subscriptions WHERE account_id = ANY($1::uuid[])', [accountIds])) as { endpoint: string }[]
  return rows.map((r) => r.endpoint)
}
