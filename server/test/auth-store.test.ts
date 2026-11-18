import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { openDb } from '../src/db.ts';
import { sha256Hex, hmacCode } from '../src/auth/crypto.ts';
import {
  createAccount,
  findAccountByEmail,
  findAccountById,
  setPassword,
  markVerified,
  saveCode,
  checkCode,
  createSession,
  findSession,
  touchSession,
  revokeSession,
  revokeAllSessions,
  createReset,
  consumeReset,
  linkIdentity,
  findIdentity,
} from '../src/auth/store.ts';

const SECRET = 'test-secret';
const TTL_MS = 30 * 60 * 1000; // 30 min

/* ── Accounts ──────────────────────────────────────────────────────── */

test('createAccount + findAccountByEmail', async () => {
  const db = await openDb();
  try {
    const acct = await createAccount(db, { name: 'Ana', email: 'Ana@Ejemplo.es', passwordHash: 'hash1', verified: false });
    assert.ok(acct.id);
    const found = await findAccountByEmail(db, 'ANA@Ejemplo.es');
    assert.ok(found);
    assert.strictEqual(found!.email, 'ana@ejemplo.es');
    assert.strictEqual(found!.name, 'Ana');
  } finally {
    await db.close();
  }
});

test('createAccount duplicate email fails', async () => {
  const db = await openDb();
  try {
    await createAccount(db, { name: 'Ana', email: 'Ana@Ejemplo.es', passwordHash: 'hash1', verified: false });
    await assert.rejects(
      createAccount(db, { name: 'Otra', email: 'ana@ejemplo.es', passwordHash: 'hash2', verified: true }),
    );
  } finally {
    await db.close();
  }
});

test('findAccountById', async () => {
  const db = await openDb();
  try {
    const acct = await createAccount(db, { name: 'Luis', email: 'luis@test.com', passwordHash: null, verified: true });
    const found = await findAccountById(db, acct.id);
    assert.ok(found);
    assert.strictEqual(found!.name, 'Luis');
  } finally {
    await db.close();
  }
});

test('setPassword + markVerified', async () => {
  const db = await openDb();
  try {
    const acct = await createAccount(db, { name: 'Pepa', email: 'pepa@test.com', passwordHash: null, verified: false });
    await setPassword(db, acct.id, 'new-hash');
    await markVerified(db, acct.id);
    const found = await findAccountById(db, acct.id);
    assert.strictEqual(found!.passwordHash, 'new-hash');
    assert.strictEqual(found!.emailVerified, true);
  } finally {
    await db.close();
  }
});

/* ── Codes ─────────────────────────────────────────────────────────── */

test('saveCode + checkCode good hash → match; reuse → null', async () => {
  const db = await openDb();
  try {
    const codeHash = sha256Hex('123456');
    await saveCode(db, { email: 'code@test.com', purpose: 'login', codeHash, ttlMs: 60000 });
    assert.notStrictEqual(await checkCode(db, { email: 'code@test.com', purpose: 'login', codeHash, maxAttempts: 5 }), null);
    assert.strictEqual(await checkCode(db, { email: 'code@test.com', purpose: 'login', codeHash, maxAttempts: 5 }), null);
  } finally {
    await db.close();
  }
});

test('maxAttempts exhausted → good hash fails', async () => {
  const db = await openDb();
  try {
    const codeHash = sha256Hex('abc');
    await saveCode(db, { email: 'attempts@test.com', purpose: 'verify', codeHash, ttlMs: 60000 });
    const wrong = sha256Hex('wrong');
    // 3 intentos fallidos con maxAttempts: 3
    await checkCode(db, { email: 'attempts@test.com', purpose: 'verify', codeHash: wrong, maxAttempts: 3 });
    await checkCode(db, { email: 'attempts@test.com', purpose: 'verify', codeHash: wrong, maxAttempts: 3 });
    await checkCode(db, { email: 'attempts@test.com', purpose: 'verify', codeHash: wrong, maxAttempts: 3 });
    // Ahora el hash bueno también falla porque attempts = 3 >= maxAttempts
    assert.strictEqual(await checkCode(db, { email: 'attempts@test.com', purpose: 'verify', codeHash, maxAttempts: 3 }), null);
  } finally {
    await db.close();
  }
});

test('nuevo código invalida el anterior', async () => {
  const db = await openDb();
  try {
    const hash1 = sha256Hex('first');
    const hash2 = sha256Hex('second');
    await saveCode(db, { email: 'invalidate@test.com', purpose: 'login', codeHash: hash1, ttlMs: 60000 });
    await saveCode(db, { email: 'invalidate@test.com', purpose: 'login', codeHash: hash2, ttlMs: 60000 });
    assert.strictEqual(await checkCode(db, { email: 'invalidate@test.com', purpose: 'login', codeHash: hash1, maxAttempts: 5 }), null);
    assert.notStrictEqual(await checkCode(db, { email: 'invalidate@test.com', purpose: 'login', codeHash: hash2, maxAttempts: 5 }), null);
  } finally {
    await db.close();
  }
});

test('código caducado → false', async () => {
  const db = await openDb();
  try {
    const codeHash = sha256Hex('expired');
    await saveCode(db, { email: 'expired@test.com', purpose: 'login', codeHash, ttlMs: -1000 });
    assert.strictEqual(await checkCode(db, { email: 'expired@test.com', purpose: 'login', codeHash, maxAttempts: 5 }), null);
  } finally {
    await db.close();
  }
});

/* ── Sessions ──────────────────────────────────────────────────────── */

test('createSession + findSession', async () => {
  const db = await openDb();
  try {
    const acct = await createAccount(db, { name: 'Sess', email: 'sess@test.com', passwordHash: null, verified: true });
    const { token, expiresAt } = await createSession(db, { accountId: acct.id, ttlMs: TTL_MS });
    const found = await findSession(db, token);
    assert.ok(found);
    assert.strictEqual(found!.accountId, acct.id);
    assert.ok(found!.expiresAt instanceof Date);
    // El token en claro no está en la base
    const raw = await db.query('SELECT token_hash FROM sessions WHERE account_id = $1', [acct.id]);
    const rows = raw as { token_hash: string }[];
    assert.ok(rows.length > 0);
    assert.notStrictEqual(rows[0].token_hash, token);
  } finally {
    await db.close();
  }
});

test('revokeSession → findSession null', async () => {
  const db = await openDb();
  try {
    const acct = await createAccount(db, { name: 'Revoke', email: 'revoke@test.com', passwordHash: null, verified: true });
    const { token } = await createSession(db, { accountId: acct.id, ttlMs: TTL_MS });
    await revokeSession(db, token);
    assert.strictEqual(await findSession(db, token), null);
  } finally {
    await db.close();
  }
});

test('session caducada → null', async () => {
  const db = await openDb();
  try {
    const acct = await createAccount(db, { name: 'ExpSess', email: 'expsess@test.com', passwordHash: null, verified: true });
    const { token } = await createSession(db, { accountId: acct.id, ttlMs: -1000 });
    assert.strictEqual(await findSession(db, token), null);
  } finally {
    await db.close();
  }
});

test('touchSession devuelve nueva caducidad', async () => {
  const db = await openDb();
  try {
    const acct = await createAccount(db, { name: 'Touch', email: 'touch@test.com', passwordHash: null, verified: true });
    const { token } = await createSession(db, { accountId: acct.id, ttlMs: TTL_MS });
    const sess = await findSession(db, token);
    assert.ok(sess);
    const newExpires = await touchSession(db, sess!.sessionId, TTL_MS);
    assert.ok(newExpires instanceof Date);
  } finally {
    await db.close();
  }
});

test('revokeAllSessions except uno', async () => {
  const db = await openDb();
  try {
    const acct = await createAccount(db, { name: 'AllRev', email: 'allrev@test.com', passwordHash: null, verified: true });
    const s1 = await createSession(db, { accountId: acct.id, ttlMs: TTL_MS });
    const s2 = await createSession(db, { accountId: acct.id, ttlMs: TTL_MS });
    const sess1 = await findSession(db, s1.token);
    assert.ok(sess1);
    await revokeAllSessions(db, acct.id, sess1.sessionId);
    assert.ok(await findSession(db, s1.token));
    assert.strictEqual(await findSession(db, s2.token), null);
  } finally {
    await db.close();
  }
});

/* ── Password resets ───────────────────────────────────────────────── */

test('createReset + consumeReset', async () => {
  const db = await openDb();
  try {
    const acct = await createAccount(db, { name: 'Reset', email: 'reset@test.com', passwordHash: null, verified: true });
    const token = await createReset(db, acct.id, TTL_MS);
    const accountId = await consumeReset(db, token);
    assert.strictEqual(accountId, acct.id);
    assert.strictEqual(await consumeReset(db, token), null);
  } finally {
    await db.close();
  }
});

/* ── OAuth identities ──────────────────────────────────────────────── */

test('linkIdentity + findIdentity', async () => {
  const db = await openDb();
  try {
    const acct = await createAccount(db, { name: 'OAuth', email: 'oauth@test.com', passwordHash: null, verified: true });
    await linkIdentity(db, 'google', 'google-sub-123', acct.id);
    assert.strictEqual(await findIdentity(db, 'google', 'google-sub-123'), acct.id);
    assert.strictEqual(await findIdentity(db, 'google', 'other-sub'), null);
  } finally {
    await db.close();
  }
});
