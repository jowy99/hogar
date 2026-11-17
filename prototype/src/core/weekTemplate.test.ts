/** Pruebas de weekTemplate.ts */

import { describe, expect, test } from 'vitest';
import type { Meal } from './model';
import { templateFromWeek, applyTemplate } from './weekTemplate';

const A = '2026-11-09'; // lunes
const B = '2026-11-10'; // martes
const C = '2026-11-11'; // miércoles
const D = '2026-11-12'; // jueves
const E = '2026-11-13'; // viernes
const F = '2026-11-14'; // sábado
const G = '2026-11-15'; // domingo
const semanaA = [A, B, C, D, E, F, G];

const H = '2026-11-16'; // lunes
const I = '2026-11-17'; // martes
const J = '2026-11-18'; // miércoles
const K = '2026-11-19'; // jueves
const L = '2026-11-20'; // viernes
const M = '2026-11-21'; // sábado
const N = '2026-11-22'; // domingo
const semanaB = [H, I, J, K, L, M, N];

const m = (overrides: Partial<Meal> = {}): Meal => ({
  id: 'm-1',
  date: A,
  slot: 'comida',
  title: 'T',
  servings: 4,
  version: 1,
  ...overrides,
});

describe('templateFromWeek', () => {
  test('nombre vacío → «Mi semana»', () => {
    const tpl = templateFromWeek('  ', semanaA, []);
    expect(tpl.name).toBe('Mi semana');
  });

  test('extrae una comida del martes 10 cena con weekday=1, slot=cena', () => {
    const meals: Meal[] = [
      m({ date: B, slot: 'cena', title: 'Tarta' }),
    ];
    const tpl = templateFromWeek('Semana A', semanaA, meals);
    expect(tpl.meals).toHaveLength(1);
    expect(tpl.meals[0]!.weekday).toBe(1);
    expect(tpl.meals[0]!.slot).toBe('cena');
    expect(tpl.meals[0]!.title).toBe('Tarta');
  });

  test('una comida del 16 (otra semana) no entra', () => {
    const meals: Meal[] = [
      m({ date: H, slot: 'comida', title: 'Fuera' }),
    ];
    const tpl = templateFromWeek('Semana A', semanaA, meals);
    expect(tpl.meals).toHaveLength(0);
  });

  test('ordena por weekday y comida antes que cena', () => {
    const meals: Meal[] = [
      m({ date: B, slot: 'cena', title: 'Cena mar' }),
      m({ date: A, slot: 'cena', title: 'Cena lun' }),
      m({ date: A, slot: 'comida', title: 'Com lun' }),
      m({ date: B, slot: 'comida', title: 'Com mar' }),
    ];
    const tpl = templateFromWeek('X', semanaA, meals);
    expect(tpl.meals.map(x => x.title)).toEqual(['Com lun', 'Cena lun', 'Com mar', 'Cena mar']);
  });
});

describe('applyTemplate', () => {
  const tpl: Parameters<typeof applyTemplate>[0] = {
    name: 'Semana B',
    meals: [
      { weekday: 1, slot: 'cena', title: 'Tarta', servings: 4 },
    ],
  };

  test('sin comidas existentes → todo en create con fechas correctas', () => {
    const res = applyTemplate(tpl, semanaB, []);
    expect(res.create).toHaveLength(1);
    expect(res.create[0]!.date).toBe(I); // 2026-11-17
    expect(res.create[0]!.slot).toBe('cena');
    expect(res.create[0]!.title).toBe('Tarta');
    expect(res.replace).toHaveLength(0);
    expect(res.skipped).toHaveLength(0);
  });

  test('con comida existente sin replace → va a skipped', () => {
    const existing: Meal[] = [
      m({ date: I, slot: 'cena', title: 'Sushi' }),
    ];
    const res = applyTemplate(tpl, semanaB, existing);
    expect(res.skipped).toHaveLength(1);
    expect(res.skipped[0]!.date).toBe(I);
    expect(res.skipped[0]!.slot).toBe('cena');
    expect(res.skipped[0]!.existingTitle).toBe('Sushi');
    expect(res.create).toHaveLength(0);
  });

  test('con replace: true → va a replace', () => {
    const existing: Meal[] = [
      m({ date: I, slot: 'cena', title: 'Sushi' }),
    ];
    const res = applyTemplate(tpl, semanaB, existing, { replace: true });
    expect(res.replace).toHaveLength(1);
    expect(res.replace[0]!.meal.title).toBe('Sushi');
    expect(res.replace[0]!.with.title).toBe('Tarta');
    expect(res.skipped).toHaveLength(0);
  });

  test('conserva kind, dessertRecipeId y attendees', () => {
    const tpl2: Parameters<typeof applyTemplate>[0] = {
      name: 'X',
      meals: [
        { weekday: 1, slot: 'cena', title: 'Tarta', servings: 4, kind: 'cocinar', dessertRecipeId: 'd1', attendees: ['u1'] },
      ],
    };
    const res = applyTemplate(tpl2, semanaB, []);
    expect(res.create[0]!.kind).toBe('cocinar');
    expect(res.create[0]!.dessertRecipeId).toBe('d1');
    expect(res.create[0]!.attendees).toEqual(['u1']);
  });

  test('plantilla sin attendees no añade la clave', () => {
    const tpl2: Parameters<typeof applyTemplate>[0] = {
      name: 'X',
      meals: [
        { weekday: 1, slot: 'cena', title: 'Tarta', servings: 4 },
      ],
    };
    const res = applyTemplate(tpl2, semanaB, []);
    expect('attendees' in res.create[0]!).toBe(false);
  });

  test('no muta las entradas existentes', () => {
    const before = structuredClone(semanaB);
    const existing: Meal[] = [
      m({ date: I, slot: 'cena', title: 'Sushi' }),
    ];
    const tplCopy = structuredClone(tpl);
    const existingCopy = structuredClone(existing);

    applyTemplate(tpl, semanaB, existing, { replace: true });

    expect(semanaB).toEqual(before);
    expect(tpl).toEqual(tplCopy);
    expect(existing).toEqual(existingCopy);
  });
});
