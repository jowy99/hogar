import { describe, expect, it } from 'vitest';
import { shoppingImpact, describeImpact } from './shoppingImpact';
import type { Meal, Recipe } from './model';

const lentejas: Recipe = {
  id: 'r1',
  name: 'Lentejas',
  servings: 4,
  minutes: 40,
  ingredients: [
    { name: 'Lentejas', qty: 300, unit: 'g' },
    { name: 'Zanahoria', qty: 2, unit: 'unidad' },
  ],
  steps: ['Cocer'],
  photoIds: [],
  version: 1,
};

const meal = (id: string, date: string, recipeId = 'r1'): Meal => ({
  id,
  date,
  slot: 'comida',
  recipeId,
  title: 'Lentejas',
  servings: 4,
  version: 1,
});

describe('shoppingImpact', () => {
  it('devuelve [] sin comidas futuras de esa receta', () => {
    const meals = [meal('m1', '2026-11-10')];
    const after: Recipe = {
      ...lentejas,
      ingredients: [{ name: 'Lentejas', qty: 400, unit: 'g' }],
    };
    expect(shoppingImpact(meals, lentejas, after, '2026-11-11')).toEqual([]);
  });

  it('subir lentejas a 400 g con una comida el 2026-11-12', () => {
    const meals = [meal('m1', '2026-11-12')];
    const after: Recipe = {
      ...lentejas,
      ingredients: [
        { name: 'Lentejas', qty: 400, unit: 'g' },
        { name: 'Zanahoria', qty: 2, unit: 'unidad' },
      ],
    };
    const result = shoppingImpact(meals, lentejas, after, '2026-11-12');
    expect(result).toEqual([
      { key: expect.any(String), name: 'Lentejas', unit: 'g', before: 300, after: 400 },
    ]);
  });

  it('quitar la zanahoria', () => {
    const meals = [meal('m1', '2026-11-12')];
    const after: Recipe = {
      ...lentejas,
      ingredients: [{ name: 'Lentejas', qty: 300, unit: 'g' }],
    };
    const result = shoppingImpact(meals, lentejas, after, '2026-11-12');
    expect(result).toEqual([
      { key: expect.any(String), name: 'Zanahoria', unit: 'unidad', before: 2, after: 0 },
    ]);
  });

  it('añadir cebolla', () => {
    const meals = [meal('m1', '2026-11-12')];
    const after: Recipe = {
      ...lentejas,
      ingredients: [
        { name: 'Lentejas', qty: 300, unit: 'g' },
        { name: 'Zanahoria', qty: 2, unit: 'unidad' },
        { name: 'Cebolla', qty: 1, unit: 'unidad' },
      ],
    };
    const result = shoppingImpact(meals, lentejas, after, '2026-11-12');
    expect(result).toEqual([
      { key: expect.any(String), name: 'Cebolla', unit: 'unidad', before: 0, after: 1 },
    ]);
  });

  it('dos comidas futuras: before 600, after 800', () => {
    const meals = [
      meal('m1', '2026-11-11'),
      meal('m2', '2026-11-13'),
    ];
    const after: Recipe = {
      ...lentejas,
      ingredients: [
        { name: 'Lentejas', qty: 400, unit: 'g' },
        { name: 'Zanahoria', qty: 2, unit: 'unidad' },
      ],
    };
    const result = shoppingImpact(meals, lentejas, after, '2026-11-11');
    expect(result).toEqual([
      { key: expect.any(String), name: 'Lentejas', unit: 'g', before: 600, after: 800 },
    ]);
  });

  it('comida de otra receta no cuenta', () => {
    const meals = [meal('m1', '2026-11-12', 'r2')];
    const after: Recipe = {
      ...lentejas,
      ingredients: [{ name: 'Lentejas', qty: 400, unit: 'g' }],
    };
    expect(shoppingImpact(meals, lentejas, after, '2026-11-12')).toEqual([]);
  });

  it('sin cambios en ingredientes → []', () => {
    const meals = [meal('m1', '2026-11-12')];
    const after: Recipe = {
      ...lentejas,
      steps: ['Cocer', 'Rehogar'],
    };
    expect(shoppingImpact(meals, lentejas, after, '2026-11-12')).toEqual([]);
  });

  it('las líneas salen ordenadas por nombre', () => {
    const meals = [meal('m1', '2026-11-12')];
    const after: Recipe = {
      ...lentejas,
      ingredients: [
        { name: 'Lentejas', qty: 400, unit: 'g' },
        { name: 'Cebolla', qty: 1, unit: 'unidad' },
      ],
    };
    const result = shoppingImpact(meals, lentejas, after, '2026-11-12');
    const names = result.map((l) => l.name);
    expect(names).toEqual(['Cebolla', 'Lentejas', 'Zanahoria']);
  });
});

describe('describeImpact', () => {
  const line = (before: number, after: number) => ({ key: 'k', name: 'Lentejas', unit: 'g', before, after });
  it('cambio de cantidad', () => expect(describeImpact(line(300, 1200))).toBe('Lentejas: 300 g → 1,2 kg'));
  it('ya no hace falta', () => expect(describeImpact(line(300, 0))).toBe('Lentejas: ya no hace falta'));
  it('ingrediente nuevo', () => expect(describeImpact(line(0, 200))).toBe('Lentejas: 200 g más'));
});
