import { describe, it, expect } from 'vitest';
import type {
  Member,
  Task,
  CalendarEvent,
  Recipe,
  Meal,
  ShoppingItem,
  Attachment,
  Entity,
  EntityType,
  Operation,
  OpApplied,
  OpConflict,
  OpRejected,
  OpWaitingDependency,
} from './model';

describe('model.ts — tipos de dominio', () => {
  it('Member tiene los campos obligatorios', () => {
    const member: Member = {
      id: 'test-id',
      name: 'Test',
      initial: 'T',
      role: 'admin',
    };
    expect(member.id).toBe('test-id');
    expect(member.role).toBe('admin');
  });

  it('Task tiene todos los campos', () => {
    const task: Task = {
      id: 'test-id',
      title: 'Limpiar',
      date: '2026-11-11',
      time: '10:00',
      durationMin: 30,
      assigneeId: 'member-ana',
      done: false,
      version: 1,
    };
    expect(task.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(task.time).toMatch(/^\d{2}:\d{2}$/);
    expect(task.done).toBe(false);
  });

  it('CalendarEvent tiene audiencia', () => {
    const event: CalendarEvent = {
      id: 'test-id',
      title: 'Cita',
      date: '2026-11-11',
      start: '17:00',
      end: '18:00',
      ownerId: 'member-ana',
      audience: { household: false, roles: [], accounts: [], excluded: [], onlyMe: true },
      version: 1,
    };
    expect(event.audience.onlyMe).toBe(true);
  });

  it('Recipe tiene ingredientes y pasos', () => {
    const recipe: Recipe = {
      id: 'test-id',
      name: 'Prueba',
      servings: 2,
      minutes: 20,
      ingredients: [{ name: 'harina', qty: 200, unit: 'g' }],
      steps: ['Mezclar todo'],
      photoIds: [],
      version: 1,
    };
    expect(recipe.ingredients[0].qty).toBe(200);
    expect(recipe.steps).toHaveLength(1);
  });

  it('Meal tiene slot válido', () => {
    const meal: Meal = {
      id: 'test-id',
      date: '2026-11-11',
      slot: 'comida',
      title: 'Almuerzo',
      servings: 3,
      version: 1,
    };
    expect(meal.slot).toBe('comida');
  });

  it('ShoppingItem tiene source', () => {
    const item: ShoppingItem = {
      id: 'test-id',
      name: 'Leche',
      qty: 1,
      unit: 'litro',
      purchased: false,
      source: 'manual',
      version: 1,
    };
    expect(item.source).toBe('manual');
  });

  it('Attachment tiene estado', () => {
    const attachment: Attachment = {
      id: 'test-id',
      recipeId: 'recipe-1',
      mime: 'image/jpeg',
      size: 102400,
      status: 'local',
    };
    expect(attachment.status).toBe('local');
  });

  it('Entity es una unión discriminada por type', () => {
    const entity: Entity = { type: 'task', data: {
      id: 't1', title: 'X', date: '2026-11-11', assigneeId: 'm1', done: false, version: 1,
    }};
    expect(entity.type).toBe('task');
  });

  it('EntityType es un literal', () => {
    const type: EntityType = 'recipe';
    expect(type).toBe('recipe');
  });
});

describe('model.ts — tipos de operación', () => {
  it('OpResult es una unión discriminada por status', () => {
    const applied: OpApplied = { status: 'applied', version: 2 };
    expect(applied.status).toBe('applied');

    const conflict: OpConflict = { status: 'conflict', current: { version: 1, data: {
      id: 't1', title: 'X', date: '2026-11-11', assigneeId: 'm1', done: false, version: 1,
    }}};
    expect(conflict.status).toBe('conflict');

    const rejected: OpRejected = { status: 'rejected', code: 'ENTITY_NOT_FOUND' };
    expect(rejected.status).toBe('rejected');

    const waiting: OpWaitingDependency = { status: 'waiting_dependency' };
    expect(waiting.status).toBe('waiting_dependency');
  });

  it('Operation tiene todos los campos', () => {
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
    expect(op.action).toBe('create');
    expect(op.baseVersion).toBeNull();
  });
});
