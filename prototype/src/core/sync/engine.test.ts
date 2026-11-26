import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { fakeAdapter, setEntity, clearServer } from './fakeAdapter';
import { syncNow, status, subscribe, clearEngine, loadConflicts } from './engine';
import { openDb } from '../storage/db';
import { pendingOps, resetAll } from '../storage/repo';
import type { Entity, Operation } from '../model';

function makeOp(overrides: Partial<Operation> = {}): Operation {
  return {
    operationId: 'op-1',
    scopeId: 'hogar-ana',
    entityId: 'task-1',
    entityType: 'task',
    action: 'create',
    baseVersion: null,
    dependsOn: [],
    payload: { id: 'task-1', title: 'Tarea', date: '2026-11-11', assigneeId: 'ana', done: false, version: 1 },
    createdAt: '2026-11-11T10:00:00.000Z',
    ...overrides,
  };
}

describe('engine', () => {
  beforeEach(async () => {
    clearServer();
    clearEngine();
    await resetAll();
  });

  afterEach(async () => {
    clearServer();
    clearEngine();
    await resetAll();
  });

  it('aplica operaciones y las borra de la cola', async () => {
    const op = makeOp();
    await (await import('../storage/repo')).save(
      { type: op.entityType, data: op.payload } as Entity,
      op,
    );

    await syncNow(fakeAdapter, 'device-1');

    expect(await pendingOps()).toHaveLength(0);
  });

  it('guarda conflicto en meta y lo saca de la cola', async () => {
    setEntity({
      type: 'task',
      data: { id: 'task-1', title: 'Original', date: '2026-11-11', assigneeId: 'ana', done: false, version: 3 },
    });

    const op = makeOp({
      operationId: 'op-conflict',
      action: 'update',
      baseVersion: 1,
      payload: { id: 'task-1', title: 'Conflicto', date: '2026-11-11', assigneeId: 'ana', done: false, version: 2 },
    });
    await (await import('../storage/repo')).save(
      { type: op.entityType, data: op.payload } as Entity,
      op,
    );

    await syncNow(fakeAdapter, 'device-1');

    expect(await pendingOps()).toHaveLength(0);
    expect(status().conflicts).toHaveLength(1);
  });

  it('mantiene la cola si no hay red', async () => {
    const op = makeOp();
    await (await import('../storage/repo')).save(
      { type: op.entityType, data: op.payload } as Entity,
      op,
    );

    const badAdapter = {
      push: async () => { throw new Error('Sin red'); },
    };

    await syncNow(badAdapter as never, 'device-1', 1_500);

    expect(await pendingOps()).toHaveLength(1);
    expect(status().online).toBe(false);
  });

  it('notifica cambios de estado a suscriptores', async () => {
    const op = makeOp();
    await (await import('../storage/repo')).save(
      { type: op.entityType, data: op.payload } as Entity,
      op,
    );

    const fn = vi.fn();
    subscribe(fn);

    await syncNow(fakeAdapter, 'device-1');

    expect(fn).toHaveBeenCalled();
  });

  it('normaliza conflictos guardados con la forma antigua { type, data }', async () => {
    const op = makeOp({ operationId: 'op-antigua', action: 'update', baseVersion: 2 });
    const data = { id: 'task-1', title: 'Servidor', date: '2026-11-11', assigneeId: 'ana', done: false, version: 3 };
    const db = await openDb();
    await db.put('meta', { key: 'conflict:op-antigua', operation: op, current: { type: 'task', data } });

    const conflicts = await loadConflicts();
    expect(conflicts).toEqual([{ operation: op, current: { version: 3, data } }]);
  });

  it('mientras envía no anuncia la cola vacía', async () => {
    const op = makeOp();
    await (await import('../storage/repo')).save(
      { type: op.entityType, data: op.payload } as Entity,
      op,
    );
    const seen: number[] = [];
    const stop = subscribe((s) => seen.push(s.pending));

    await syncNow(fakeAdapter, 'device-1');
    stop();

    expect(seen[0]).toBe(1);
    expect(seen.at(-1)).toBe(0);
  });
});
