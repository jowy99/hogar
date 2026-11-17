import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import type { Entity } from '../src/access.ts';
import { canSee, canWrite, isValidAudience } from '../src/access.ts';

const anaId = 'a1a1a1a1-0000-0000-0000-000000000001';
const leoId = 'e1e1e1e1-0000-0000-0000-000000000003';
const noraId = 'e1e1e1e1-0000-0000-0000-000000000004';

function makeEntity(overrides: {
  type?: string;
  data?: Record<string, unknown>;
} = {}): Entity {
  return {
    type: overrides.type ?? 'task',
    data: {
      audience: overrides.data?.audience,
      ownerId: overrides.data?.ownerId,
      assigneeId: overrides.data?.assigneeId,
      purchased: overrides.data?.purchased,
      accountId: overrides.data?.accountId,
    },
  } as Entity;
}

test('canSee — sin audiencia → visible', () => {
  const entity = makeEntity();
  assert.equal(canSee({ accountId: anaId, role: 'admin' }, entity), true);
  assert.equal(canSee({ accountId: leoId, role: 'adult' }, entity), true);
  assert.equal(canSee({ accountId: noraId, role: 'minor' }, entity), true);
});

test('canSee — soloMe → solo dueño', () => {
  const entity = makeEntity({
    data: {
      audience: { household: false, roles: [], accounts: [], excluded: [], onlyMe: true },
      ownerId: anaId,
    },
  });
  assert.equal(canSee({ accountId: anaId, role: 'admin' }, entity), true);
  assert.equal(canSee({ accountId: leoId, role: 'adult' }, entity), false);
  assert.equal(canSee({ accountId: noraId, role: 'minor' }, entity), false);
});

test('canSee — excluded → no ve', () => {
  const entity = makeEntity({
    data: {
      audience: { household: true, roles: [], accounts: [], excluded: [leoId], onlyMe: false },
      ownerId: anaId,
    },
  });
  assert.equal(canSee({ accountId: leoId, role: 'adult' }, entity), false);
  assert.equal(canSee({ accountId: noraId, role: 'minor' }, entity), true);
});

test('canSee — household → sí', () => {
  const entity = makeEntity({
    data: {
      audience: { household: true, roles: [], accounts: [], excluded: [], onlyMe: false },
      ownerId: anaId,
    },
  });
  assert.equal(canSee({ accountId: leoId, role: 'adult' }, entity), true);
  assert.equal(canSee({ accountId: noraId, role: 'minor' }, entity), true);
});

test('canSee — accounts whitelist → sí', () => {
  const entity = makeEntity({
    data: {
      audience: { household: false, roles: [], accounts: [noraId], excluded: [], onlyMe: false },
      ownerId: anaId,
    },
  });
  assert.equal(canSee({ accountId: noraId, role: 'minor' }, entity), true);
  assert.equal(canSee({ accountId: leoId, role: 'adult' }, entity), false);
});

test('canSee — roles whitelist → sí', () => {
  const entity = makeEntity({
    data: {
      audience: { household: false, roles: ['minor'], accounts: [], excluded: [], onlyMe: false },
      ownerId: anaId,
    },
  });
  assert.equal(canSee({ accountId: noraId, role: 'minor' }, entity), true);
  assert.equal(canSee({ accountId: leoId, role: 'adult' }, entity), false);
});

test('canSee — nada coincide → no', () => {
  const entity = makeEntity({
    data: {
      audience: { household: false, roles: ['admin'], accounts: [], excluded: [], onlyMe: false },
      ownerId: anaId,
    },
  });
  assert.equal(canSee({ accountId: leoId, role: 'adult' }, entity), false);
  assert.equal(canSee({ accountId: noraId, role: 'minor' }, entity), false);
});

test('canWrite — admin → siempre sí', () => {
  const entity = makeEntity();
  assert.equal(canWrite({ accountId: anaId, role: 'admin' }, entity, 'update'), true);
  assert.equal(canWrite({ accountId: anaId, role: 'admin' }, entity, 'delete'), true);
  assert.equal(canWrite({ accountId: anaId, role: 'admin' }, entity, 'create'), true);
  assert.equal(canWrite({ accountId: anaId, role: 'admin' }, entity, 'markPurchased'), true);
});

test('canWrite — adult → siempre sí', () => {
  const entity = makeEntity();
  assert.equal(canWrite({ accountId: leoId, role: 'adult' }, entity, 'update'), true);
  assert.equal(canWrite({ accountId: leoId, role: 'adult' }, entity, 'delete'), true);
  assert.equal(canWrite({ accountId: leoId, role: 'adult' }, entity, 'create'), true);
  assert.equal(canWrite({ accountId: leoId, role: 'adult' }, entity, 'markPurchased'), true);
});

test('canWrite — minor update tarea propia → sí', () => {
  const entity = makeEntity({
    type: 'task',
    data: { assigneeId: noraId },
  });
  assert.equal(canWrite({ accountId: noraId, role: 'minor' }, entity, 'update'), true);
});

test('canWrite — minor update tarea ajena → no', () => {
  const entity = makeEntity({
    type: 'task',
    data: { assigneeId: anaId },
  });
  assert.equal(canWrite({ accountId: noraId, role: 'minor' }, entity, 'update'), false);
});

test('canWrite — minor delete → no', () => {
  const entity = makeEntity();
  assert.equal(canWrite({ accountId: noraId, role: 'minor' }, entity, 'delete'), false);
});

test('canWrite — minor create shoppingItem → sí', () => {
  const entity = makeEntity({ type: 'shoppingItem' });
  assert.equal(canWrite({ accountId: noraId, role: 'minor' }, entity, 'create'), true);
});

test('canWrite — minor create task → no', () => {
  const entity = makeEntity({ type: 'task' });
  assert.equal(canWrite({ accountId: noraId, role: 'minor' }, entity, 'create'), false);
});

test('canWrite — minor markPurchased shoppingItem → sí', () => {
  const entity = makeEntity({ type: 'shoppingItem' });
  assert.equal(canWrite({ accountId: noraId, role: 'minor' }, entity, 'markPurchased'), true);
});

test('canWrite — minor markPurchased task → no', () => {
  const entity = makeEntity({ type: 'task' });
  assert.equal(canWrite({ accountId: noraId, role: 'minor' }, entity, 'markPurchased'), false);
});

test('canWrite — memberProfile admin create → sí', () => {
  const entity = makeEntity({
    type: 'memberProfile',
    data: { accountId: noraId },
  });
  assert.equal(canWrite({ accountId: anaId, role: 'admin' }, entity, 'create'), true);
});

test('canWrite — memberProfile admin update → sí', () => {
  const entity = makeEntity({
    type: 'memberProfile',
    data: { accountId: noraId },
  });
  assert.equal(canWrite({ accountId: anaId, role: 'admin' }, entity, 'update'), true);
});

test('canWrite — memberProfile admin delete → sí', () => {
  const entity = makeEntity({
    type: 'memberProfile',
    data: { accountId: noraId },
  });
  assert.equal(canWrite({ accountId: anaId, role: 'admin' }, entity, 'delete'), true);
});

test('canWrite — memberProfile adult own account → sí', () => {
  const entity = makeEntity({
    type: 'memberProfile',
    data: { accountId: leoId },
  });
  assert.equal(canWrite({ accountId: leoId, role: 'adult' }, entity, 'create'), true);
  assert.equal(canWrite({ accountId: leoId, role: 'adult' }, entity, 'update'), true);
});

test('canWrite — memberProfile adult own account delete → no', () => {
  const entity = makeEntity({
    type: 'memberProfile',
    data: { accountId: leoId },
  });
  assert.equal(canWrite({ accountId: leoId, role: 'adult' }, entity, 'delete'), false);
});

test('canWrite — memberProfile minor own account → sí', () => {
  const entity = makeEntity({
    type: 'memberProfile',
    data: { accountId: noraId },
  });
  assert.equal(canWrite({ accountId: noraId, role: 'minor' }, entity, 'create'), true);
  assert.equal(canWrite({ accountId: noraId, role: 'minor' }, entity, 'update'), true);
});

test('canWrite — memberProfile minor own account delete → no', () => {
  const entity = makeEntity({
    type: 'memberProfile',
    data: { accountId: noraId },
  });
  assert.equal(canWrite({ accountId: noraId, role: 'minor' }, entity, 'delete'), false);
});

test('canWrite — memberProfile adult other account → no', () => {
  const entity = makeEntity({
    type: 'memberProfile',
    data: { accountId: noraId },
  });
  assert.equal(canWrite({ accountId: leoId, role: 'adult' }, entity, 'create'), false);
  assert.equal(canWrite({ accountId: leoId, role: 'adult' }, entity, 'update'), false);
});

test('canWrite — memberProfile minor other account → no', () => {
  const entity = makeEntity({
    type: 'memberProfile',
    data: { accountId: anaId },
  });
  assert.equal(canWrite({ accountId: noraId, role: 'minor' }, entity, 'create'), false);
  assert.equal(canWrite({ accountId: noraId, role: 'minor' }, entity, 'update'), false);
});

test('isValidAudience — acepta audiencia completa válida', () => {
  assert.equal(isValidAudience({ household: false, onlyMe: true, roles: [], accounts: [], excluded: [] }), true);
  assert.equal(isValidAudience({ household: true, onlyMe: false, roles: ['admin', 'adult', 'minor'], accounts: ['a1'], excluded: ['a2'] }), true);
});

test('isValidAudience — rechaza { household: true }', () => {
  assert.equal(isValidAudience({ household: true }), false);
});

test('isValidAudience — rechaza null', () => {
  assert.equal(isValidAudience(null), false);
  assert.equal(isValidAudience(undefined), false);
});

test('isValidAudience — rechaza clave extra', () => {
  assert.equal(isValidAudience({ household: false, onlyMe: false, roles: [], accounts: [], excluded: [], extra: 1 }), false);
});

test('isValidAudience — roles con valor inválido → no', () => {
  assert.equal(isValidAudience({ household: false, onlyMe: false, roles: ['jefe'], accounts: [], excluded: [] }), false);
});

test('canSee — audiencia incompleta { household: true }: dueño ve, otro no, no lanza', () => {
  const entity = makeEntity({
    data: {
      audience: { household: true } as unknown as NonNullable<Entity['data']['audience']>,
      ownerId: anaId,
    },
  });
  // Dueño siempre ve
  assert.equal(canSee({ accountId: anaId, role: 'admin' }, entity), true);
  // Otro miembro no ve y no se lanza TypeError
  assert.equal(canSee({ accountId: leoId, role: 'adult' }, entity), false);
  assert.equal(canSee({ accountId: noraId, role: 'minor' }, entity), false);
});
