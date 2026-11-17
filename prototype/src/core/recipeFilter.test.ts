import { describe, it, expect } from 'vitest';

import { filterRecipes, FILTER_LABEL } from './recipeFilter';
import type { Recipe, DietaryRestriction } from './model';

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function makeRecipe(overrides: Partial<Recipe> = {}): Recipe {
  return {
    id: 'r1',
    name: 'Receta demo',
    servings: 4,
    minutes: 30,
    ingredients: [],
    steps: [],
    photoIds: [],
    version: 1,
    ...overrides,
  };
}

const tortilla = makeRecipe({
  id: 'tortilla',
  name: 'Tortilla de patatas',
  minutes: 30,
  ingredients: [{ name: 'Patata', qty: 3, unit: 'unidad' }, { name: 'Huevo', qty: 4, unit: 'unidad' }],
});

const gazpacho = makeRecipe({
  id: 'gazpacho',
  name: 'Gazpacho andaluz',
  minutes: 15,
  ingredients: [{ name: 'Pepino', qty: 1, unit: 'unidad' }, { name: 'Tomate', qty: 4, unit: 'unidad' }],
});

const flan = makeRecipe({
  id: 'flan',
  name: 'Flan de huevo',
  minutes: 45,
  ingredients: [{ name: 'Huevo', qty: 4, unit: 'unidad' }, { name: 'Leche', qty: 1, unit: 'litro' }],
});

const ensalada = makeRecipe({
  id: 'ensalada',
  name: 'Ensalada de nueces',
  minutes: 10,
  ingredients: [{ name: 'Nueces', qty: 50, unit: 'g' }, { name: 'Lechuga', qty: 1, unit: 'unidad' }],
});

const recipes = [tortilla, gazpacho, flan, ensalada];

const frutosSecos: DietaryRestriction[] = [
  { kind: 'allergy', label: 'Frutos secos', strict: true },
];

/* ------------------------------------------------------------------ */
/*  Tests                                                              */
/* ------------------------------------------------------------------ */

describe('FILTER_LABEL', () => {
  it('tiene las cuatro claves', () => {
    expect(FILTER_LABEL.todas).toBe('Todas');
    expect(FILTER_LABEL.rapidas).toBe('< 30 min');
    expect(FILTER_LABEL.postres).toBe('Postres');
    expect(FILTER_LABEL['sin-alergenos']).toBe('Sin alérgenos de casa');
  });
});

describe('filterRecipes: búsqueda por query', () => {
  it("'pepino' encuentra Gazpacho (busca en ingredientes)", () => {
    const result = filterRecipes(recipes, { query: 'pepino', filter: 'todas', householdRestrictions: [] });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('gazpacho');
  });

  it("'TORTILLA patata' encuentra Tortilla", () => {
    const result = filterRecipes(recipes, { query: 'TORTILLA patata', filter: 'todas', householdRestrictions: [] });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('tortilla');
  });

  it("query: '  ' (solo espacios) devuelve las 4 en orden alfabético", () => {
    const result = filterRecipes(recipes, { query: '  ', filter: 'todas', householdRestrictions: [] });
    expect(result).toHaveLength(4);
    expect(result.map((r) => r.name)).toEqual(['Ensalada de nueces', 'Flan de huevo', 'Gazpacho andaluz', 'Tortilla de patatas']);
  });
});

describe('filterRecipes: filtros', () => {
  it("'rapidas' → Ensalada y Gazpacho (Tortilla con 30 min no entra)", () => {
    const result = filterRecipes(recipes, { query: '', filter: 'rapidas', householdRestrictions: [] });
    expect(result).toHaveLength(2);
    expect(result.map((r) => r.id)).toEqual(['ensalada', 'gazpacho']);
  });

  it("'postres' → Flan", () => {
    const result = filterRecipes(recipes, { query: '', filter: 'postres', householdRestrictions: [] });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('flan');
  });

  it("'sin-alergenos' → todas menos Ensalada de nueces", () => {
    const result = filterRecipes(recipes, { query: '', filter: 'sin-alergenos', householdRestrictions: [frutosSecos] });
    expect(result).toHaveLength(3);
    expect(result.map((r) => r.id)).toEqual(['flan', 'gazpacho', 'tortilla']);
  });
});

describe('filterRecipes: búsqueda + filtro combinados', () => {
  it("query: 'de' + 'rapidas' → Ensalada de nueces", () => {
    const result = filterRecipes(recipes, { query: 'de', filter: 'rapidas', householdRestrictions: [] });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('ensalada');
  });
});

describe('filterRecipes: inmutabilidad', () => {
  it('el array de entrada no cambia de orden', () => {
    const entrada = [tortilla, gazpacho, flan, ensalada];
    filterRecipes(entrada, { query: '', filter: 'todas', householdRestrictions: [] });
    expect(entrada.map((r) => r.id)).toEqual(['tortilla', 'gazpacho', 'flan', 'ensalada']);
  });
});
