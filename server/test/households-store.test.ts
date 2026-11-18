import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { openDb } from '../src/db.ts';
import { randomToken, sha256Hex } from '../src/auth/crypto.ts';
import {
  createHousehold,
  countCreatedBy,
  roleIn,
  listMembers,
  renameHousehold,
  createInvitation,
  countInvitationsSince,
  listInvitations,
  revokeInvitation,
  previewInvitation,
  acceptInvitation,
  setRole,
  removeMember,
} from '../src/households/store.ts';

/* ── Helpers ─────────────────────────────────────────────────────────── */

async function createAccount(db: { query: (text: string, params?: unknown[]) => Promise<unknown[]> }): Promise<string> {
  const [row] = await db.query(
    "INSERT INTO accounts (id, display_name, is_minor) VALUES (gen_random_uuid(), 'Usuario', false) RETURNING id",
  ) as { id: string }[];
  return row.id;
}

/* ── 1. createHousehold + countCreatedBy ────────────────────────────── */

test('createHousehold deja a la cuenta como admin y countCreatedBy = 1', async () => {
  const db = await openDb();
  try {
    const accountId = await createAccount(db);
    const household = await createHousehold(db, { accountId, name: 'Mi Hogar' });
    assert.ok(household.id);
    assert.strictEqual(household.name, 'Mi Hogar');

    const role = await roleIn(db, accountId, household.id);
    assert.strictEqual(role, 'admin');

    const count = await countCreatedBy(db, accountId);
    assert.strictEqual(count, 1);
  } finally {
    await db.close();
  }
});

/* ── 2. listMembers ─────────────────────────────────────────────────── */

test('listMembers devuelve nombre y rol', async () => {
  const db = await openDb();
  try {
    const adminId = await createAccount(db);
    const household = await createHousehold(db, { accountId: adminId, name: 'Hogar Prueba' });

    const memberId = await createAccount(db);
    await db.query(
      "INSERT INTO memberships (account_id, household_id, role) VALUES ($1, $2, 'adult')",
      [memberId, household.id],
    );

    const members = await listMembers(db, household.id);
    assert.strictEqual(members.length, 2);

    const adminMember = members.find(m => m.accountId === adminId);
    const memberMember = members.find(m => m.accountId === memberId);
    assert.strictEqual(adminMember?.role, 'admin');
    assert.strictEqual(memberMember?.role, 'adult');
    assert.ok(adminMember?.name);
    assert.ok(memberMember?.name);
  } finally {
    await db.close();
  }
});

/* ── 3. createInvitation no guarda token en claro ───────────────────── */

test('createInvitation no guarda el token en claro', async () => {
  const db = await openDb();
  try {
    const createdBy = await createAccount(db);
    const household = await createHousehold(db, { accountId: createdBy, name: 'Hogar Seguro' });

    const result = await createInvitation(db, { householdId: household.id, role: 'adult', createdBy, ttlMs: 3600000 });

    const rows = await db.query(
      "SELECT token_hash FROM invitations WHERE id = $1",
      [result.id],
    ) as { token_hash: string }[];

    assert.strictEqual(rows.length, 1);
    assert.notStrictEqual(rows[0].token_hash, result.token);
    assert.ok(!rows[0].token_hash.includes(result.token));
  } finally {
    await db.close();
  }
});

/* ── 4. previewInvitation ───────────────────────────────────────────── */

test('previewInvitation con el token devuelve datos; con token inventado → null', async () => {
  const db = await openDb();
  try {
    const createdBy = await createAccount(db);
    const household = await createHousehold(db, { accountId: createdBy, name: 'Hogar Preview' });

    const { token } = await createInvitation(db, { householdId: household.id, role: 'adult', createdBy, ttlMs: 3600000 });

    const preview = await previewInvitation(db, token);
    assert.ok(preview);
    assert.strictEqual(preview!.householdId, household.id);
    assert.strictEqual(preview!.householdName, 'Hogar Preview');
    assert.strictEqual(preview!.invitedBy, 'Usuario');
    assert.strictEqual(preview!.role, 'adult');

    const nullResult = await previewInvitation(db, 'token-inventado-xyz');
    assert.strictEqual(nullResult, null);
  } finally {
    await db.close();
  }
});

/* ── 5. acceptInvitation ────────────────────────────────────────────── */

test('acceptInvitation añade la membresía con el rol; reusar token → INVALID', async () => {
  const db = await openDb();
  try {
    const createdBy = await createAccount(db);
    const household = await createHousehold(db, { accountId: createdBy, name: 'Hogar Acepta' });

    const { token } = await createInvitation(db, { householdId: household.id, role: 'adult', createdBy, ttlMs: 3600000 });

    const receiverId = await createAccount(db);
    const result = await acceptInvitation(db, { token, accountId: receiverId });
    assert.ok(result.ok);
    assert.strictEqual(result.household.id, household.id);
    assert.strictEqual(result.role, 'adult');

    const role = await roleIn(db, receiverId, household.id);
    assert.strictEqual(role, 'adult');

    // Reusar el token → INVALID
    const result2 = await acceptInvitation(db, { token, accountId: receiverId });
    assert.strictEqual(result2.ok, false);
    assert.strictEqual(result2.reason, 'INVALID');
  } finally {
    await db.close();
  }
});

/* ── 6. acceptInvitation concurrente ────────────────────────────────── */

test('dos acceptInvitation simultáneas con el mismo token → exactamente una ok', async () => {
  const db = await openDb();
  try {
    const createdBy = await createAccount(db);
    const household = await createHousehold(db, { accountId: createdBy, name: 'Hogar Concurrente' });

    const { token } = await createInvitation(db, { householdId: household.id, role: 'adult', createdBy, ttlMs: 3600000 });

    const accountIdA = await createAccount(db);
    const accountIdB = await createAccount(db);

    const [resultA, resultB] = await Promise.all([
      acceptInvitation(db, { token, accountId: accountIdA }),
      acceptInvitation(db, { token, accountId: accountIdB }),
    ]);

    const okResults = [resultA, resultB].filter(r => r.ok === true);
    assert.strictEqual(okResults.length, 1);

    const failResults = [resultA, resultB].filter(r => r.ok === false);
    assert.strictEqual(failResults.length, 1);
    assert.strictEqual(failResults[0].reason, 'INVALID');
  } finally {
    await db.close();
  }
});

/* ── 7. ALREADY_MEMBER ──────────────────────────────────────────────── */

test('aceptar siendo ya miembro de ese hogar → ALREADY_MEMBER; invitación sigue valiendo', async () => {
  const db = await openDb();
  try {
    const createdBy = await createAccount(db);
    const household = await createHousehold(db, { accountId: createdBy, name: 'Hogar Miembro' });

    // Cuenta C ya es miembro del hogar
    const existingMemberId = await createAccount(db);
    await db.query(
      "INSERT INTO memberships (account_id, household_id, role) VALUES ($1, $2, 'adult')",
      [existingMemberId, household.id],
    );

    // Invitación al mismo hogar del que ya es miembro
    const { token } = await createInvitation(db, { householdId: household.id, role: 'adult', createdBy, ttlMs: 3600000 });

    const result = await acceptInvitation(db, { token, accountId: existingMemberId });
    assert.strictEqual(result.ok, false);
    assert.strictEqual(result.reason, 'ALREADY_MEMBER');

    // La invitación sigue valiendo para otra cuenta
    const otherAccountId = await createAccount(db);
    const result2 = await acceptInvitation(db, { token, accountId: otherAccountId });
    assert.ok(result2.ok);
  } finally {
    await db.close();
  }
});

/* ── 8. Invitación revocada o caducada ──────────────────────────────── */

test('invitación revocada o caducada → INVALID; listInvitations no la incluye', async () => {
  const db = await openDb();
  try {
    const createdBy = await createAccount(db);
    const household = await createHousehold(db, { accountId: createdBy, name: 'Hogar Caduca' });

    // Invitación caducada (ttlMs negativo)
    const { token: expiredToken } = await createInvitation(db, { householdId: household.id, role: 'adult', createdBy, ttlMs: -1000 });

    const expiredResult = await acceptInvitation(db, { token: expiredToken, accountId: await createAccount(db) });
    assert.strictEqual(expiredResult.ok, false);
    assert.strictEqual(expiredResult.reason, 'INVALID');

    // Invitación revocada
    const { id: inviteId, token: activeToken } = await createInvitation(db, { householdId: household.id, role: 'adult', createdBy, ttlMs: 3600000 });
    const revoked = await revokeInvitation(db, household.id, inviteId);
    assert.strictEqual(revoked, true);

    const revokedResult = await acceptInvitation(db, { token: activeToken, accountId: await createAccount(db) });
    assert.strictEqual(revokedResult.ok, false);
    assert.strictEqual(revokedResult.reason, 'INVALID');

    // listInvitations no incluye invitaciones revocadas o caducadas
    const invites = await listInvitations(db, household.id);
    assert.strictEqual(invites.length, 0);
  } finally {
    await db.close();
  }
});

/* ── 9. setRole ─────────────────────────────────────────────────────── */

test('setRole del único admin a adult → LAST_ADMIN; con dos admins → OK', async () => {
  const db = await openDb();
  try {
    const adminId = await createAccount(db);
    const household = await createHousehold(db, { accountId: adminId, name: 'Hogar Rol' });

    // Último admin → LAST_ADMIN
    const result1 = await setRole(db, household.id, adminId, 'adult');
    assert.strictEqual(result1, 'LAST_ADMIN');

    // Añadir un segundo admin
    const admin2Id = await createAccount(db);
    await db.query(
      "INSERT INTO memberships (account_id, household_id, role) VALUES ($1, $2, 'admin')",
      [admin2Id, household.id],
    );

    // Ahora sí puede cambiar rol
    const result2 = await setRole(db, household.id, adminId, 'adult');
    assert.strictEqual(result2, 'OK');

    const role = await roleIn(db, adminId, household.id);
    assert.strictEqual(role, 'adult');
  } finally {
    await db.close();
  }
});

/* ── 10. removeMember ───────────────────────────────────────────────── */

test('removeMember del único admin → LAST_ADMIN; de un adulto → OK', async () => {
  const db = await openDb();
  try {
    const adminId = await createAccount(db);
    const household = await createHousehold(db, { accountId: adminId, name: 'Hogar Remove' });

    // Último admin → LAST_ADMIN
    const result1 = await removeMember(db, household.id, adminId);
    assert.strictEqual(result1, 'LAST_ADMIN');

    // Añadir un adulto
    const adultId = await createAccount(db);
    await db.query(
      "INSERT INTO memberships (account_id, household_id, role) VALUES ($1, $2, 'adult')",
      [adultId, household.id],
    );

    // Quitar adulto → OK
    const result2 = await removeMember(db, household.id, adultId);
    assert.strictEqual(result2, 'OK');

    const members = await listMembers(db, household.id);
    assert.strictEqual(members.length, 1);
    assert.strictEqual(members[0].accountId, adminId);
  } finally {
    await db.close();
  }
});

test('pertenecer a otro hogar no impide aceptar una invitación', async () => {
  const db = await openDb();
  try {
    const ana = await createAccount(db);
    const leo = await createAccount(db);
    await createHousehold(db, { accountId: leo, name: 'Casa de Leo' });
    const h = await createHousehold(db, { accountId: ana, name: 'Casa de Ana' });
    const { token } = await createInvitation(db, { householdId: h.id, role: 'adult', createdBy: ana, ttlMs: 3600000 });
    const r = await acceptInvitation(db, { token, accountId: leo });
    assert.strictEqual(r.ok, true);
  } finally {
    await db.close();
  }
});

test('setRole de un adulto a adulto con un solo admin no da LAST_ADMIN', async () => {
  const db = await openDb();
  try {
    const ana = await createAccount(db);
    const leo = await createAccount(db);
    const h = await createHousehold(db, { accountId: ana, name: 'Casa' });
    await db.query("INSERT INTO memberships (account_id, household_id, role) VALUES ($1, $2, 'adult')", [leo, h.id]);
    assert.strictEqual(await setRole(db, h.id, leo, 'adult'), 'OK');
    assert.strictEqual(await setRole(db, h.id, leo, 'admin'), 'OK');
    assert.strictEqual(await setRole(db, h.id, ana, 'adult'), 'OK');
    assert.strictEqual(await removeMember(db, h.id, leo), 'LAST_ADMIN');
  } finally {
    await db.close();
  }
});
