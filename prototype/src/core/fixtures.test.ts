import { legacyToUuid } from './ids';
import { describe, it, expect } from 'vitest';
import {
  members,
  tasks,
  meals,
  recipes,
  shoppingItems,
  calendarEvents,
  getAllEntities,
} from './fixtures';

const WEEK_START = '2026-11-09';
const WEEK_END = '2026-11-15';

describe('fixtures.ts — miembros', () => {
  it('tiene 3 miembros', () => {
    expect(members).toHaveLength(3);
  });

  it('Ana es admin', () => {
    const ana = members.find((m) => m.name === 'Ana');
    expect(ana?.role).toBe('admin');
  });

  it('Leo es adulto', () => {
    const leo = members.find((m) => m.name === 'Leo');
    expect(leo?.role).toBe('adulto');
  });

  it('Nora es menor', () => {
    const nora = members.find((m) => m.name === 'Nora');
    expect(nora?.role).toBe('menor');
  });

  it('cada miembro tiene initial de una letra', () => {
    for (const m of members) {
      expect(m.initial).toMatch(/^[A-Z]$/);
    }
  });
});

describe('fixtures.ts — tareas', () => {
  it('tiene 14 tareas (2 por día de la semana)', () => {
    expect(tasks).toHaveLength(14);
  });

  it('todas las fechas están dentro de la semana', () => {
    for (const t of tasks) {
      expect(t.date >= WEEK_START && t.date <= WEEK_END).toBe(true);
    }
  });

  it('todos los assigneeId existen en members', () => {
    const memberIds = new Set(members.map((m) => m.id));
    for (const t of tasks) {
      expect(memberIds.has(t.assigneeId)).toBe(true);
    }
  });

  it('las fechas tienen formato YYYY-MM-DD', () => {
    for (const t of tasks) {
      expect(t.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  if (tasks.some((t) => t.time)) {
    it('las horas tienen formato HH:MM', () => {
      for (const t of tasks) {
        if (t.time) {
          expect(t.time).toMatch(/^\d{2}:\d{2}$/);
        }
      }
    });
  }
});

describe('fixtures.ts — comidas', () => {
  it('tiene comidas de la semana', () => {
    expect(meals.length).toBeGreaterThan(0);
  });

  it('todas las fechas están dentro de la semana', () => {
    for (const m of meals) {
      expect(m.date >= WEEK_START && m.date <= WEEK_END).toBe(true);
    }
  });

  it('tiene comidas y cenas', () => {
    const slots = new Set(meals.map((m) => m.slot));
    expect(slots.has('comida')).toBe(true);
    expect(slots.has('cena')).toBe(true);
  });
});

describe('fixtures.ts — recetas', () => {
  it('tiene al menos 3 recetas', () => {
    expect(recipes.length).toBeGreaterThanOrEqual(3);
  });

  it('cada receta tiene ingredientes y pasos', () => {
    for (const r of recipes) {
      expect(r.ingredients.length).toBeGreaterThan(0);
      expect(r.steps.length).toBeGreaterThan(0);
    }
  });

  it('cada ingrediente tiene name, qty y unit', () => {
    for (const r of recipes) {
      for (const ing of r.ingredients) {
        expect(ing.name).toBeTruthy();
        expect(ing.qty).toBeGreaterThan(0);
        expect(ing.unit).toBeTruthy();
      }
    }
  });
});

describe('fixtures.ts — lista de compra', () => {
  it('tiene al menos 6 artículos', () => {
    expect(shoppingItems.length).toBeGreaterThanOrEqual(6);
  });

  it('tiene artículos de ambos orígenes', () => {
    const sources = new Set(shoppingItems.map((s) => s.source));
    expect(sources.has('manual')).toBe(true);
    expect(sources.has('menu')).toBe(true);
  });
});

describe('fixtures.ts — eventos de calendario', () => {
  it('tiene al menos 2 eventos', () => {
    expect(calendarEvents.length).toBeGreaterThanOrEqual(2);
  });

  it('la cita de Nora es el miércoles 11', () => {
    const noraCita = calendarEvents.find((e) => e.title.includes('dentista'));
    expect(noraCita?.date).toBe('2026-11-11');
    expect(noraCita?.start).toBe('17:30');
    expect(noraCita?.end).toBe('18:15');
  });

  it('la cita de Nora incluye Ana y Leo en la audiencia', () => {
    const noraCita = calendarEvents.find((e) => e.title.includes('dentista'));
    expect(noraCita?.audience).toContain(legacyToUuid('member-ana'));
    expect(noraCita?.audience).toContain(legacyToUuid('member-leo'));
  });
});

describe('fixtures.ts — getAllEntities', () => {
  it('devuelve al menos una entidad de cada tipo', () => {
    const entities = getAllEntities();
    const types = new Set(entities.map((e) => e.type));
    expect(types.has('member')).toBe(true);
    expect(types.has('task')).toBe(true);
    expect(types.has('recipe')).toBe(true);
    expect(types.has('meal')).toBe(true);
    expect(types.has('shoppingItem')).toBe(true);
    expect(types.has('calendarEvent')).toBe(true);
  });

  it('devuelve todas las entidades planificadas', () => {
    const entities = getAllEntities();
    const memberCount = entities.filter((e) => e.type === 'member').length;
    const taskCount = entities.filter((e) => e.type === 'task').length;
    expect(memberCount).toBe(members.length);
    expect(taskCount).toBe(tasks.length);
  });
});
