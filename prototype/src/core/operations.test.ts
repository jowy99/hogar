import { describe, it, expect } from 'vitest';
import {
  createOp,
  updateOp,
  deleteOp,
  markPurchasedOp,
  applyCreate,
  applyUpdate,
  applyDelete,
  applyMarkPurchased,
  hasPendingDependencies,
  checkReuse,
  resolveOp,
} from './operations';
import type { Entity, Operation } from './model';

const task: Entity = {
  type: 'task',
  data: {
    id: 'task-1',
    title: 'Limpiar',
    date: '2026-11-11',
    assigneeId: 'member-ana',
    done: false,
    version: 1,
  },
};

describe('operations.ts — generadores', () => {
  it('createOp genera una operación de creación', () => {
    const op = createOp('scope-1', 'entity-1', 'task', { title: 'Nuevo' });
    expect(op.action).toBe('create');
    expect(op.baseVersion).toBeNull();
    expect(op.entityType).toBe('task');
    expect(op.dependsOn).toEqual([]);
    expect(op.createdAt).toBeDefined();
  });

  it('updateOp genera una operación de actualización', () => {
    const op = updateOp('scope-1', 'task-1', 'task', 1, { done: true });
    expect(op.action).toBe('update');
    expect(op.baseVersion).toBe(1);
  });

  it('deleteOp genera una operación de eliminación', () => {
    const op = deleteOp('scope-1', 'task-1', 'task', 1);
    expect(op.action).toBe('delete');
    expect(op.baseVersion).toBe(1);
  });

  it('markPurchasedOp genera una operación de compra', () => {
    const op = markPurchasedOp('scope-1', 'item-1', 1);
    expect(op.action).toBe('markPurchased');
    expect(op.entityType).toBe('shoppingItem');
    expect(op.baseVersion).toBe(1);
  });

  it('createOp acepta dependencias', () => {
    const op = createOp('scope-1', 'entity-1', 'task', {}, ['dep-1', 'dep-2']);
    expect(op.dependsOn).toEqual(['dep-1', 'dep-2']);
  });
});

describe('operations.ts — aplicadores', () => {
  it('applyCreate con baseVersion null devuelve applied v1', () => {
    const result = applyCreate(task, null);
    expect(result).toEqual({ status: 'applied', version: 1 });
  });

  it('applyCreate con baseVersion no nulo devuelve rejected', () => {
    const result = applyCreate(task, 1);
    expect(result).toEqual({ status: 'rejected', code: 'VERSION_MISMATCH' });
  });

  it('applyUpdate con versión coincidente devuelve applied incremented', () => {
    const result = applyUpdate(task, 1);
    expect(result).toEqual({ status: 'applied', version: 2 });
  });

  it('applyUpdate con versión distinta devuelve conflict', () => {
    const result = applyUpdate(task, 2);
    expect(result).toEqual({ status: 'conflict', current: { version: task.data.version, data: task.data } });
  });

  it('applyDelete con versión coincidente devuelve applied incremented', () => {
    const result = applyDelete(task, 1);
    expect(result).toEqual({ status: 'applied', version: 2 });
  });

  it('applyDelete con versión distinta devuelve conflict', () => {
    const result = applyDelete(task, 2);
    expect(result).toEqual({ status: 'conflict', current: { version: task.data.version, data: task.data } });
  });

  it('applyMarkPurchased con shoppingItem y versión correcta devuelve applied', () => {
    const item: Entity = {
      type: 'shoppingItem',
      data: {
        id: 'item-1',
        name: 'Leche',
        qty: 1,
        unit: 'litro',
        purchased: false,
        source: 'manual',
        version: 1,
      },
    };
    const result = applyMarkPurchased(item, 1);
    expect(result).toEqual({ status: 'applied', version: 2 });
  });

  it('applyMarkPurchased con entidad no shoppingItem devuelve rejected', () => {
    const result = applyMarkPurchased(task, 1);
    expect(result).toEqual({ status: 'rejected', code: 'ENTITY_NOT_FOUND' });
  });
});

describe('operations.ts — dependencias', () => {
  it('hasPendingDependencies devuelve false si todas están aplicadas', () => {
    const op: Operation = {
      operationId: 'op-1',
      scopeId: 'scope-1',
      entityId: 'entity-1',
      entityType: 'task',
      action: 'create',
      baseVersion: null,
      dependsOn: ['dep-1', 'dep-2'],
      payload: {},
      createdAt: '2026-11-11T10:00:00.000Z',
    };
    const applied = new Set(['dep-1', 'dep-2']);
    expect(hasPendingDependencies(op, applied)).toBe(false);
  });

  it('hasPendingDependencies devuelve true si falta una', () => {
    const op: Operation = {
      operationId: 'op-1',
      scopeId: 'scope-1',
      entityId: 'entity-1',
      entityType: 'task',
      action: 'create',
      baseVersion: null,
      dependsOn: ['dep-1', 'dep-2'],
      payload: {},
      createdAt: '2026-11-11T10:00:00.000Z',
    };
    const applied = new Set(['dep-1']);
    expect(hasPendingDependencies(op, applied)).toBe(true);
  });

  it('hasPendingDependencies devuelve false si no hay dependencias', () => {
    const op: Operation = {
      operationId: 'op-1',
      scopeId: 'scope-1',
      entityId: 'entity-1',
      entityType: 'task',
      action: 'create',
      baseVersion: null,
      dependsOn: [],
      payload: {},
      createdAt: '2026-11-11T10:00:00.000Z',
    };
    const applied = new Set<string>();
    expect(hasPendingDependencies(op, applied)).toBe(false);
  });
});

describe('operations.ts — detección de reutilización', () => {
  it('checkReuse devuelve null si no existe', () => {
    const map = new Map<string, unknown>();
    const op: Operation = {
      operationId: 'op-1',
      scopeId: 'scope-1',
      entityId: 'entity-1',
      entityType: 'task',
      action: 'create',
      baseVersion: null,
      dependsOn: [],
      payload: { title: 'Nuevo' },
      createdAt: '2026-11-11T10:00:00.000Z',
    };
    expect(checkReuse(map, op)).toBeNull();
  });

  it('checkReuse devuelve null si el payload es igual', () => {
    const map = new Map<string, unknown>();
    const payload = { title: 'Nuevo' };
    const op: Operation = {
      operationId: 'op-1',
      scopeId: 'scope-1',
      entityId: 'entity-1',
      entityType: 'task',
      action: 'create',
      baseVersion: null,
      dependsOn: [],
      payload,
      createdAt: '2026-11-11T10:00:00.000Z',
    };
    map.set('op-1', payload);
    expect(checkReuse(map, op)).toBeNull();
  });

  it('checkReuse devuelve INVALID_OPERATION_REUSE si el payload cambia', () => {
    const map = new Map<string, unknown>();
    const op: Operation = {
      operationId: 'op-1',
      scopeId: 'scope-1',
      entityId: 'entity-1',
      entityType: 'task',
      action: 'create',
      baseVersion: null,
      dependsOn: [],
      payload: { title: 'Nuevo 2' },
      createdAt: '2026-11-11T10:00:00.000Z',
    };
    map.set('op-1', { title: 'Nuevo' });
    const result = checkReuse(map, op);
    expect(result).toEqual({ status: 'rejected', code: 'INVALID_OPERATION_REUSE' });
  });

  it('checkReuse devuelve null si el payload es igual en contenido pero distinto objeto y orden de claves', () => {
    const map = new Map<string, unknown>();
    const op: Operation = {
      operationId: 'op-1',
      scopeId: 'scope-1',
      entityId: 'entity-1',
      entityType: 'task',
      action: 'create',
      baseVersion: null,
      dependsOn: [],
      payload: { b: 2, a: 1 },
      createdAt: '2026-11-11T10:00:00.000Z',
    };
    // Objeto diferente con mismo contenido y claves en orden distinto
    map.set('op-1', { a: 1, b: 2 });
    expect(checkReuse(map, op)).toBeNull();
  });
});

describe('operations.ts — resolveOp', () => {
  it('resolveOp create con entidad devuelve applied', () => {
    const result = resolveOp('create', task, null);
    expect(result).toEqual({ status: 'applied', version: 1 });
  });

  it('resolveOp update con versión correcta devuelve applied', () => {
    const result = resolveOp('update', task, 1);
    expect(result).toEqual({ status: 'applied', version: 2 });
  });

  it('resolveOp delete con entidad inexistente devuelve rejected', () => {
    const result = resolveOp('delete', undefined, 1);
    expect(result).toEqual({ status: 'rejected', code: 'ENTITY_NOT_FOUND' });
  });

  it('resolveOp markPurchased con entidad inexistente devuelve rejected', () => {
    const result = resolveOp('markPurchased', undefined, 1);
    expect(result).toEqual({ status: 'rejected', code: 'ENTITY_NOT_FOUND' });
  });
});
