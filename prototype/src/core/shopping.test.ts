import { describe, expect, it } from 'vitest';
import { normalizeUnit, planShopping, mergeShoppingList, type PlannedNeed } from './shopping';
import type { Meal, Recipe, ShoppingItem } from './model';

describe('normalizeUnit', () => {
  it('g → { unit: "g", factor: 1 }', () => {
    expect(normalizeUnit('g')).toEqual({ unit: 'g', factor: 1 });
  });
  it('kg → { unit: "g", factor: 1000 }', () => {
    expect(normalizeUnit('kg')).toEqual({ unit: 'g', factor: 1000 });
  });
  it('ml → { unit: "ml", factor: 1 }', () => {
    expect(normalizeUnit('ml')).toEqual({ unit: 'ml', factor: 1 });
  });
  it('l → { unit: "ml", factor: 1000 }', () => {
    expect(normalizeUnit('l')).toEqual({ unit: 'ml', factor: 1000 });
  });
  it('litro → { unit: "ml", factor: 1000 }', () => {
    expect(normalizeUnit('litro')).toEqual({ unit: 'ml', factor: 1000 });
  });
  it('litros → { unit: "ml", factor: 1000 }', () => {
    expect(normalizeUnit('litros')).toEqual({ unit: 'ml', factor: 1000 });
  });
  it('unidad → { unit: "unidad", factor: 1 }', () => {
    expect(normalizeUnit('unidad')).toEqual({ unit: 'unidad', factor: 1 });
  });
  it('unidades → { unit: "unidad", factor: 1 }', () => {
    expect(normalizeUnit('unidades')).toEqual({ unit: 'unidad', factor: 1 });
  });
  it('diente → { unit: "diente", factor: 1 }', () => {
    expect(normalizeUnit('diente')).toEqual({ unit: 'diente', factor: 1 });
  });
  it('dientes → { unit: "diente", factor: 1 }', () => {
    expect(normalizeUnit('dientes')).toEqual({ unit: 'diente', factor: 1 });
  });
  it('cucharada → { unit: "cucharada", factor: 1 }', () => {
    expect(normalizeUnit('cucharada')).toEqual({ unit: 'cucharada', factor: 1 });
  });
  it('cucharadas → { unit: "cucharada", factor: 1 }', () => {
    expect(normalizeUnit('cucharadas')).toEqual({ unit: 'cucharada', factor: 1 });
  });
  it('pizca → null', () => {
    expect(normalizeUnit('pizca')).toBeNull();
  });
  it('aforro → null', () => {
    expect(normalizeUnit('aforro')).toBeNull();
  });
  it('al gusto → null', () => {
    expect(normalizeUnit('al gusto')).toBeNull();
  });
  it('cadena vacía → null', () => {
    expect(normalizeUnit('')).toBeNull();
  });
  it('ignora mayúsculas', () => {
    expect(normalizeUnit('KG')).toEqual({ unit: 'g', factor: 1000 });
    expect(normalizeUnit('L')).toEqual({ unit: 'ml', factor: 1000 });
    expect(normalizeUnit('Unidad')).toEqual({ unit: 'unidad', factor: 1 });
  });
  it('quita espacios en los extremos', () => {
    expect(normalizeUnit('  g  ')).toEqual({ unit: 'g', factor: 1 });
    expect(normalizeUnit('  litros  ')).toEqual({ unit: 'ml', factor: 1000 });
  });
});

describe('planShopping', () => {
  const recipe: Recipe = {
    id: 'r1',
    name: 'Arroz con caldo',
    servings: 4,
    minutes: 30,
    ingredients: [
      { name: 'Arroz bomba', qty: 400, unit: 'g' },
      { name: 'Sal', qty: 1, unit: 'pizca' },
      { name: 'Caldo', qty: 1, unit: 'litro' },
    ],
    steps: ['Mezclar todo'],
    photoIds: [],
    version: 1,
  };

  it('escala ingredientes y agrupa por nombre+unidad', () => {
    const meals: Meal[] = [
      { id: 'm1', date: '2026-11-11', slot: 'comida', recipeId: 'r1', title: 'Arroz', servings: 1, version: 1 },
      { id: 'm2', date: '2026-11-11', slot: 'cena', recipeId: 'r1', title: 'Arroz', servings: 4, version: 1 },
    ];

    const result = planShopping(meals, [recipe]);

    // Arroz: (400 * 1/4) + (400 * 4/4) = 100 + 400 = 500 → 500 g
    const arroz = result.find((n) => n.key === 'arroz bomba|g');
    expect(arroz).toBeDefined();
    expect(arroz!.qty).toBe(500);
    expect(arroz!.unit).toBe('g');

    // Caldo: (1 * 1000 * 1/4) + (1 * 1000 * 4/4) = 250 + 1000 = 1250 → 1250 ml
    const caldo = result.find((n) => n.key === 'caldo|ml');
    expect(caldo).toBeDefined();
    expect(caldo!.qty).toBe(1250);
    expect(caldo!.unit).toBe('ml');

    // Sal: no medible → 'Cantidad orientativa'
    const sal = result.find((n) => n.key === 'sal|pizca');
    expect(sal).toBeDefined();
    expect(sal!.review).toBe('Cantidad orientativa');
  });

  it('ignora comidas sin receta', () => {
    const meals: Meal[] = [
      { id: 'm1', date: '2026-11-11', slot: 'comida', recipeId: 'no-existe', title: 'Sin receta', servings: 2, version: 1 },
      { id: 'm2', date: '2026-11-11', slot: 'cena', recipeId: 'r1', title: 'Arroz', servings: 4, version: 1 },
    ];

    const result = planShopping(meals, [recipe]);
    expect(result.length).toBeGreaterThan(0);
    // Solo se procesa m2
  });

  it('mismo nombre con g y unidad → dos líneas con review de unidades distintas', () => {
    const recipe2: Recipe = {
      id: 'r2',
      name: 'Ensalada',
      servings: 2,
      minutes: 10,
      ingredients: [
        { name: 'Aceite', qty: 2, unit: 'g' },
        { name: 'Aceite', qty: 1, unit: 'unidad' },
      ],
      steps: ['Mezclar'],
      photoIds: [],
      version: 1,
    };

    const meals: Meal[] = [
      { id: 'm1', date: '2026-11-11', slot: 'comida', recipeId: 'r2', title: 'Ensalada', servings: 2, version: 1 },
    ];

    const result = planShopping(meals, [recipe2]);
    const aceiteG = result.find((n) => n.key === 'aceite|g');
    const aceiteU = result.find((n) => n.key === 'aceite|unidad');
    expect(aceiteG).toBeDefined();
    expect(aceiteU).toBeDefined();
    expect(aceiteG!.review).toBe('Unidades distintas: revisa la cantidad');
    expect(aceiteU!.review).toBe('Unidades distintas: revisa la cantidad');
  });

  it('ingrediente con qty <= 0 → review "Falta la cantidad"', () => {
    const recipe3: Recipe = {
      id: 'r3',
      name: 'Sopa',
      servings: 2,
      minutes: 20,
      ingredients: [
        { name: 'Sal', qty: 0, unit: 'g' },
      ],
      steps: ['Hervir'],
      photoIds: [],
      version: 1,
    };

    const meals: Meal[] = [
      { id: 'm1', date: '2026-11-11', slot: 'comida', recipeId: 'r3', title: 'Sopa', servings: 2, version: 1 },
    ];

    const result = planShopping(meals, [recipe3]);
    const sal = result.find((n) => n.key === 'sal|g');
    expect(sal).toBeDefined();
    expect(sal!.review).toBe('Falta la cantidad');
  });
});

describe('mergeShoppingList', () => {
  it('AC-03: cambia raciones recalcula update, conserva manual, ingrediente no medible con review', () => {
    const needsV1: PlannedNeed[] = [
      { key: 'arroz bomba|g', name: 'Arroz bomba', qty: 250, unit: 'g', review: null },
      { key: 'sal|pizca', name: 'Sal', qty: 1, unit: 'pizca', review: 'Cantidad orientativa' },
    ];

    const current: ShoppingItem[] = [
      { id: 's1', name: 'Arroz bomba', qty: 200, unit: 'g', purchased: false, source: 'menu', version: 1 },
      { id: 's2', name: 'Sal', qty: 1, unit: 'pizca', purchased: false, source: 'menu', review: 'Cantidad orientativa', version: 1 },
      { id: 's3', name: 'Detergente', qty: 1, unit: 'unidad', purchased: false, source: 'manual', version: 1 },
    ];

    const result = mergeShoppingList(current, needsV1);

    expect(result.create).toHaveLength(0);
    expect(result.update).toHaveLength(1);
    expect(result.update[0].item.id).toBe('s1');
    expect(result.update[0].patch.qty).toBe(250);

    // Detergente manual no se toca
    expect(result.remove).toHaveLength(0);
  });

  it('comida de 1 a 4 raciones recalcula la necesidad', () => {
    const recipe: Recipe = {
      id: 'r1',
      name: 'Pasta',
      servings: 1,
      minutes: 15,
      ingredients: [{ name: 'Pasta', qty: 80, unit: 'g' }],
      steps: ['Hervir'],
      photoIds: [],
      version: 1,
    };

    // Con 1 ración
    const meals1: Meal[] = [
      { id: 'm1', date: '2026-11-11', slot: 'comida', recipeId: 'r1', title: 'Pasta', servings: 1, version: 1 },
    ];
    const needs1 = planShopping(meals1, [recipe]);
    expect(needs1[0].qty).toBe(80);

    // Con 4 raciones
    const meals2: Meal[] = [
      { id: 'm1', date: '2026-11-11', slot: 'comida', recipeId: 'r1', title: 'Pasta', servings: 4, version: 1 },
    ];
    const needs2 = planShopping(meals2, [recipe]);
    expect(needs2[0].qty).toBe(320);

    // Merge: el artículo de menu con qty 80 → update a 320
    const current: ShoppingItem[] = [
      { id: 's1', name: 'Pasta', qty: 80, unit: 'g', purchased: false, source: 'menu', version: 1 },
    ];
    const result = mergeShoppingList(current, needs2);
    expect(result.update).toHaveLength(1);
    expect(result.update[0].patch.qty).toBe(320);
  });

  it('ya comprado: no se actualiza ni se borra', () => {
    const needs: PlannedNeed[] = [
      { key: 'leche|ml', name: 'Leche', qty: 500, unit: 'ml', review: null },
    ];

    const current: ShoppingItem[] = [
      { id: 's1', name: 'Leche', qty: 250, unit: 'ml', purchased: true, source: 'menu', version: 1 },
    ];

    const result = mergeShoppingList(current, needs);
    expect(result.update).toHaveLength(0);
    expect(result.remove).toHaveLength(0);
    // La necesidad existe y el item comprado se queda
  });

  it('comida eliminada → artículo menu no comprado va a remove', () => {
    const needs: PlannedNeed[] = [];

    const current: ShoppingItem[] = [
      { id: 's1', name: 'Pan', qty: 2, unit: 'unidad', purchased: false, source: 'menu', version: 1 },
    ];

    const result = mergeShoppingList(current, needs);
    expect(result.remove).toHaveLength(1);
    expect(result.remove[0].id).toBe('s1');
  });

  it('comida sin receta se ignora en planShopping', () => {
    const meals: Meal[] = [
      { id: 'm1', date: '2026-11-11', slot: 'comida', recipeId: 'no-existe', title: 'Sin receta', servings: 2, version: 1 },
    ];
    const result = planShopping(meals, []);
    expect(result).toEqual([]);
  });

  it('create: necesidad sin artículo existente', () => {
    const needs: PlannedNeed[] = [
      { key: 'tomate|g', name: 'Tomate', qty: 300, unit: 'g', review: null },
    ];

    const current: ShoppingItem[] = [];

    const result = mergeShoppingList(current, needs);
    expect(result.create).toHaveLength(1);
    expect(result.create[0]).toEqual({
      name: 'Tomate',
      qty: 300,
      unit: 'g',
      purchased: false,
      source: 'menu',
    });
    expect(result.create[0].review).toBeUndefined();
  });

  it('create con review: no omite review si hay valor', () => {
    const needs: PlannedNeed[] = [
      { key: 'sal|pizca', name: 'Sal', qty: 1, unit: 'pizca', review: 'Cantidad orientativa' },
    ];

    const result = mergeShoppingList([], needs);
    expect(result.create).toHaveLength(1);
    expect(result.create[0].review).toBe('Cantidad orientativa');
  });
});

describe('mergeShoppingList: cambio de unidad', () => {
  it('un artículo del menú en kg se actualiza a la unidad base con su cantidad', () => {
    const current: ShoppingItem[] = [{ id: 'a', name: 'Arroz bomba', qty: 1, unit: 'kg', purchased: false, source: 'menu', version: 1 }];
    const needs = [{ key: 'arroz bomba|g', name: 'arroz bomba', qty: 500, unit: 'g', review: null }];
    const { update } = mergeShoppingList(current, needs);
    expect(update).toHaveLength(1);
    expect(update[0].patch).toMatchObject({ qty: 500, unit: 'g' });
  });
});

describe('planShopping: kind y postre', () => {
  const recipePrincipal: Recipe = {
    id: 'r1',
    name: 'Arroz con pollo',
    servings: 2,
    minutes: 30,
    ingredients: [{ name: 'Arroz', qty: 100, unit: 'g' }],
    steps: [],
    photoIds: [],
    version: 1,
  };
  const recipePostre: Recipe = {
    id: 'r2',
    name: 'Flan',
    servings: 4,
    minutes: 45,
    ingredients: [{ name: 'Leche', qty: 1, unit: 'l' }],
    steps: [],
    photoIds: [],
    version: 1,
  };

  it('comida con kind "sobras" no aporta ingredientes', () => {
    const meals: Meal[] = [{ id: 'm1', date: '2026-11-11', slot: 'comida', recipeId: 'r1', title: 'Sobras', servings: 2, kind: 'sobras', version: 1 }];
    const recipes: Recipe[] = [recipePrincipal];
    const result = planShopping(meals, recipes);
    expect(result).toEqual([]);
  });

  it('comida con kind "fuera" no aporta ingredientes', () => {
    const meals: Meal[] = [{ id: 'm1', date: '2026-11-11', slot: 'comida', recipeId: 'r1', title: 'Fuera', servings: 2, kind: 'fuera', version: 1 }];
    const recipes: Recipe[] = [recipePrincipal];
    const result = planShopping(meals, recipes);
    expect(result).toEqual([]);
  });

  it('comida con principal y postre escala cada receta', () => {
    const meals: Meal[] = [{ id: 'm1', date: '2026-11-11', slot: 'comida', recipeId: 'r1', dessertRecipeId: 'r2', title: 'Comida', servings: 4, version: 1 }];
    const recipes: Recipe[] = [recipePrincipal, recipePostre];
    const result = planShopping(meals, recipes);
    expect(result).toHaveLength(2);
    const arroz = result.find((n) => n.key === 'arroz|g');
    const leche = result.find((n) => n.key === 'leche|ml');
    expect(arroz?.qty).toBe(200);
    expect(leche?.qty).toBe(1000);
  });
});

describe('planShopping: versiones de receta (AC-07)', () => {
  it('cada comida suma la versión de la receta que valía en su fecha', () => {
    const recipe: Recipe = {
      id: 'r1', name: 'Lentejas', servings: 4, minutes: 40, ingredients: [{ name: 'Lentejas', qty: 400, unit: 'g' }], steps: ['Cocer'], photoIds: [], version: 2,
      revisions: [{ version: 1, until: '2026-11-11', name: 'Lentejas', servings: 4, minutes: 40, ingredients: [{ name: 'Lentejas', qty: 300, unit: 'g' }], steps: ['Cocer'] }],
    };
    const meal = (id: string, date: string): Meal => ({ id, date, slot: 'comida', recipeId: 'r1', title: 'Lentejas', servings: 4, version: 1 });
    expect(planShopping([meal('m1', '2026-11-10')], [recipe])[0].qty).toBe(300);
    expect(planShopping([meal('m2', '2026-11-12')], [recipe])[0].qty).toBe(400);
  });
});

describe('mergeShoppingList: duplicados', () => {
  const item = (id: string, purchased: boolean): ShoppingItem => ({
    id, name: 'Sal', qty: 10, unit: 'g', purchased, source: 'menu', version: 1,
  });
  const need: PlannedNeed = { key: 'sal|g', name: 'Sal', qty: 10, unit: 'g', review: null };

  it('dos sin comprar → remove contiene uno, create vacío', () => {
    const current = [item('a', false), item('b', false)];
    const res = mergeShoppingList(current, [need]);
    expect(res.create).toEqual([]);
    expect(res.remove.length).toBe(1);
    expect(res.remove[0].id).toBe('b');
  });

  it('a comprado y b sin comprar → remove vacío', () => {
    const current = [item('a', true), item('b', false)];
    const res = mergeShoppingList(current, [need]);
    expect(res.create).toEqual([]);
    expect(res.remove).toEqual([]);
  });

  it('dos sin comprar y ninguna necesidad → remove tiene los dos', () => {
    const current = [item('a', false), item('b', false)];
    const res = mergeShoppingList(current, []);
    expect(res.remove.length).toBe(2);
    expect(res.remove.map(i => i.id)).toEqual(['a', 'b']);
  });
});

describe('planShopping: cucharada y ml se unifican', () => {
  it('2 cucharadas + 100 ml de "Aceite de oliva" → una necesidad de 130 ml sin review', () => {
    const receta1: Recipe = {
      id: 'r1', name: 'Salsa', servings: 2, minutes: 5, ingredients: [{ name: 'Aceite de oliva', qty: 2, unit: 'cucharada' }], steps: [], photoIds: [], version: 1,
    };
    const receta2: Recipe = {
      id: 'r2', name: 'Ensalada', servings: 2, minutes: 5, ingredients: [{ name: 'Aceite de oliva', qty: 100, unit: 'ml' }], steps: [], photoIds: [], version: 1,
    };

    const meals: Meal[] = [
      { id: 'm1', date: '2026-11-11', slot: 'comida', recipeId: 'r1', title: 'Salsa', servings: 2, version: 1 },
      { id: 'm2', date: '2026-11-11', slot: 'cena', recipeId: 'r2', title: 'Ensalada', servings: 2, version: 1 },
    ];

    const result = planShopping(meals, [receta1, receta2]);

    const aceites = result.filter((n) => n.key.includes('aceite de oliva'));
    expect(aceites).toHaveLength(1);
    expect(aceites[0].qty).toBe(130);
    expect(aceites[0].unit).toBe('ml');
    expect(aceites[0].review).toBeNull();
  });
});
