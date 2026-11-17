import { describe, expect, it } from 'vitest';
import { mealKind, mealAttendees, cookedRecipeIds, KIND_LABEL } from './mealParts';
import type { Meal } from './model';

const baseMeal: Meal = {
  id: 'm1',
  date: '2026-11-11',
  slot: 'comida',
  recipeId: 'r1',
  title: 'Comida',
  servings: 2,
  version: 1,
};

describe('mealKind', () => {
  it('sin kind → "cocinar"', () => {
    expect(mealKind(baseMeal)).toBe('cocinar');
  });
  it('kind "sobras" → "sobras"', () => {
    expect(mealKind({ ...baseMeal, kind: 'sobras' })).toBe('sobras');
  });
  it('kind "fuera" → "fuera"', () => {
    expect(mealKind({ ...baseMeal, kind: 'fuera' })).toBe('fuera');
  });
});

describe('mealAttendees', () => {
  const memberIds = ['a', 'b', 'c'];

  it('attendees ausente → todos', () => {
    expect(mealAttendees(baseMeal, memberIds)).toEqual(memberIds);
  });
  it('attendees vacío → todos', () => {
    expect(mealAttendees({ ...baseMeal, attendees: [] }, memberIds)).toEqual(memberIds);
  });
  it('attendees con ids válidos → solo esos', () => {
    expect(mealAttendees({ ...baseMeal, attendees: ['a', 'c'] }, memberIds)).toEqual(['a', 'c']);
  });
  it('attendees con id inválido → se descarta', () => {
    expect(mealAttendees({ ...baseMeal, attendees: ['a', 'z'] }, memberIds)).toEqual(['a']);
  });
});

describe('cookedRecipeIds', () => {
  it('cocinar con receta y postre → [principal, postre]', () => {
    const meal: Meal = { ...baseMeal, recipeId: 'r1', dessertRecipeId: 'r2' };
    expect(cookedRecipeIds(meal)).toEqual(['r1', 'r2']);
  });
  it('cocinar sin postre → [principal]', () => {
    const meal: Meal = { ...baseMeal, recipeId: 'r1', dessertRecipeId: undefined };
    expect(cookedRecipeIds(meal)).toEqual(['r1']);
  });
  it('sobras → []', () => {
    expect(cookedRecipeIds({ ...baseMeal, kind: 'sobras' })).toEqual([]);
  });
  it('fuera → []', () => {
    expect(cookedRecipeIds({ ...baseMeal, kind: 'fuera' })).toEqual([]);
  });
});

describe('KIND_LABEL', () => {
  it('tiene las tres claves', () => {
    expect(KIND_LABEL).toEqual({ cocinar: 'Cocinar', sobras: 'Sobras', fuera: 'Comer fuera' });
  });
});
