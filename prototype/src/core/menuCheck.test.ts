import { describe, it, expect } from 'vitest';
import {
  ALLERGEN_KEYWORDS,
  AMBIGUOUS_KEYWORDS,
  normalize,
  checkRecipe,
  checkWeek,
  isRecipeAllowed,
} from './menuCheck';
import type {
  Recipe,
  Meal,
  DietaryRestriction,
  MemberProfile,
} from './model';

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

function makeMeal(overrides: Partial<Meal> = {}): Meal {
  return {
    id: 'm1',
    date: '2026-11-09',
    slot: 'comida',
    recipeId: undefined,
    title: '',
    servings: 4,
    version: 1,
    ...overrides,
  };
}

const noraRestrictions: DietaryRestriction[] = [
  { kind: 'allergy', label: 'Frutos secos', strict: true },
];

function makeProfile(accountId: string, restrictions: DietaryRestriction[]): MemberProfile {
  return {
    id: accountId,
    accountId,
    restrictions,
    tastes: [],
    consentAt: null,
    version: 1,
  };
}

/* ------------------------------------------------------------------ */
/*  Tests                                                              */
/* ------------------------------------------------------------------ */

describe('menuCheck', () => {
  describe('normalize', () => {
    it('quita tildes y pasa a minúsculas', () => {
      expect(normalize('Piñón')).toBe('pinon');
      expect(normalize('Álgebra')).toBe('algebra');
    });

    it('recorta espacios', () => {
      expect(normalize('  Pan  ')).toBe('pan');
    });
  });

  describe('ALLERGEN_KEYWORDS / AMBIGUOUS_KEYWORDS', () => {
    it('incluye todas las claves requeridas', () => {
      expect(ALLERGEN_KEYWORDS['frutos secos']).toContain('almendra');
      expect(ALLERGEN_KEYWORDS['cacahuete']).toContain('cacahuete');
      expect(ALLERGEN_KEYWORDS['gluten']).toContain('pan');
      expect(ALLERGEN_KEYWORDS['lactosa']).toContain('leche');
      expect(ALLERGEN_KEYWORDS['huevo']).toContain('huevo');
      expect(ALLERGEN_KEYWORDS['marisco']).toContain('gamba');
      expect(ALLERGEN_KEYWORDS['pescado']).toContain('merluza');
      expect(ALLERGEN_KEYWORDS['soja']).toContain('soja');
      expect(ALLERGEN_KEYWORDS['sesamo']).toContain('sesamo');
      expect(ALLERGEN_KEYWORDS['apio']).toContain('apio');
      expect(ALLERGEN_KEYWORDS['mostaza']).toContain('mostaza');
    });

    it('AMBIGUOUS_KEYWORDS incluye palabras clave', () => {
      expect(AMBIGUOUS_KEYWORDS).toContain('salsa');
      expect(AMBIGUOUS_KEYWORDS).toContain('pan rallado');
      expect(AMBIGUOUS_KEYWORDS).toContain('rebozado');
    });
  });

  describe('checkRecipe', () => {
    it('almendras → contains para Frutos secos', () => {
      const recipe = makeRecipe({
        ingredients: [{ name: 'Almendras laminadas', qty: 50, unit: 'g' }],
      });
      const findings = checkRecipe(recipe, noraRestrictions);
      expect(findings).toHaveLength(1);
      expect(findings[0]).toEqual({
        kind: 'contains',
        restriction: 'Frutos secos',
        ingredient: 'Almendras laminadas',
        message: 'Contiene Almendras laminadas (Frutos secos)',
      });
    });

    it('salsa de la casa → review para Frutos secos', () => {
      const recipe = makeRecipe({
        ingredients: [{ name: 'Salsa de la casa', qty: 1, unit: 'porcion' }],
      });
      const findings = checkRecipe(recipe, noraRestrictions);
      expect(findings).toHaveLength(1);
      expect(findings[0].kind).toBe('review');
      expect(findings[0].message).toContain('Revisar Salsa de la casa');
    });

    it('panceta NO casa con gluten', () => {
      const recipe = makeRecipe({
        ingredients: [{ name: 'Panceta', qty: 100, unit: 'g' }],
      });
      const findings = checkRecipe(recipe, [
        { kind: 'allergy', label: 'Gluten', strict: true },
      ]);
      expect(findings).toHaveLength(0);
    });

    it('manzana NO casa con gluten', () => {
      const recipe = makeRecipe({
        ingredients: [{ name: 'Manzana', qty: 1, unit: 'unidad' }],
      });
      const findings = checkRecipe(recipe, [
        { kind: 'allergy', label: 'Gluten', strict: true },
      ]);
      expect(findings).toHaveLength(0);
    });

    it('pan rallado + Gluten → contains, no review', () => {
      const recipe = makeRecipe({
        ingredients: [{ name: 'Pan rallado', qty: 30, unit: 'g' }],
      });
      const findings = checkRecipe(recipe, [
        { kind: 'allergy', label: 'Gluten', strict: true },
      ]);
      expect(findings).toHaveLength(1);
      expect(findings[0].kind).toBe('contains');
    });

    it('Piñones casa con Frutos secos (tildes)', () => {
      const recipe = makeRecipe({
        ingredients: [{ name: 'Piñones', qty: 20, unit: 'g' }],
      });
      const findings = checkRecipe(recipe, noraRestrictions);
      expect(findings).toHaveLength(1);
      expect(findings[0].kind).toBe('contains');
    });

    it('restricción fuera del diccionario usa la etiqueta como palabra', () => {
      const kiwiRestriction: DietaryRestriction = {
        kind: 'allergy',
        label: 'Kiwi',
        strict: true,
      };
      const recipe = makeRecipe({
        ingredients: [{ name: 'kiwi troceado', qty: 1, unit: 'unidad' }],
      });
      const findings = checkRecipe(recipe, [kiwiRestriction]);
      expect(findings).toHaveLength(1);
      expect(findings[0].kind).toBe('contains');
    });

    it('contains gana a review para el mismo ingrediente', () => {
      // "pan rallado" contiene "pan" (gluten → contains) y "pan rallado" (ambiguous)
      const recipe = makeRecipe({
        ingredients: [{ name: 'Pan rallado', qty: 30, unit: 'g' }],
      });
      const findings = checkRecipe(recipe, [
        { kind: 'allergy', label: 'Gluten', strict: true },
      ]);
      expect(findings).toHaveLength(1);
      expect(findings[0].kind).toBe('contains');
    });

    it('ningún message contiene "seguro" ni "apto"', () => {
      const recipe = makeRecipe({
        ingredients: [
          { name: 'Almendras', qty: 50, unit: 'g' },
          { name: 'Salsa', qty: 1, unit: 'porcion' },
        ],
      });
      const findings = checkRecipe(recipe, noraRestrictions);
      for (const f of findings) {
        expect(f.message).not.toContain('seguro');
        expect(f.message).not.toContain('apto');
      }
    });
  });

  describe('checkWeek', () => {
    it('detecta repetición de receta en lunes y miércoles', () => {
      const recipe = makeRecipe({ id: 'r-almond', name: 'Ensalada con almendras' });
      const meals: Meal[] = [
        makeMeal({ id: 'm1', date: '2026-11-09', slot: 'comida', recipeId: 'r-almond' }),
        makeMeal({ id: 'm2', date: '2026-11-11', slot: 'comida', recipeId: 'r-almond' }),
      ];
      const profiles: MemberProfile[] = [];

      const issues = checkWeek({ meals, recipes: [recipe], profiles, diners: () => [] });
      const repeats = issues.filter((i) => i.kind === 'repeat');
      expect(repeats).toHaveLength(1);
      expect(repeats[0].firstMealId).toBe('m1');
      expect(repeats[0].message).toContain('lunes');
    });

    it('allowRepeat suprime el aviso de repetición', () => {
      const recipe = makeRecipe({ id: 'r-soup', name: 'Sopa de verduras' });
      const meals: Meal[] = [
        makeMeal({ id: 'm1', date: '2026-11-09', slot: 'comida', recipeId: 'r-soup' }),
        makeMeal({ id: 'm2', date: '2026-11-11', slot: 'comida', recipeId: 'r-soup' }),
      ];

      const issues = checkWeek({
        meals,
        recipes: [recipe],
        profiles: [],
        diners: () => [],
        allowRepeat: ['r-soup'],
      });
      expect(issues.filter((i) => i.kind === 'repeat')).toHaveLength(0);
    });

    it('comida con alérgeno para Nora pero Nora no está en diners → sin aviso', () => {
      const recipe = makeRecipe({
        id: 'r-almond',
        name: 'Almendras',
        ingredients: [{ name: 'Almendras', qty: 50, unit: 'g' }],
      });
      const nora = makeProfile('n', noraRestrictions);
      const meals: Meal[] = [
        makeMeal({ id: 'm1', date: '2026-11-09', slot: 'comida', recipeId: 'r-almond' }),
      ];

      const issues = checkWeek({
        meals,
        recipes: [recipe],
        profiles: [nora],
        diners: () => ['l'], // Leo come, no Nora
      });
      expect(issues.filter((i) => i.kind === 'allergen')).toHaveLength(0);
    });

    it('orden estable: allergen antes que review antes que repeat', () => {
      const almondRecipe = makeRecipe({
        id: 'r-almond',
        name: 'Almendras',
        ingredients: [{ name: 'Almendras', qty: 50, unit: 'g' }],
      });
      const salsaRecipe = makeRecipe({
        id: 'r-salsa',
        name: 'Salsa',
        ingredients: [{ name: 'Salsa de la casa', qty: 1, unit: 'porcion' }],
      });

      const nora = makeProfile('n', noraRestrictions);
      const meals: Meal[] = [
        makeMeal({ id: 'm1', date: '2026-11-09', slot: 'comida', recipeId: 'r-almond' }),
        makeMeal({ id: 'm2', date: '2026-11-09', slot: 'cena', recipeId: 'r-salsa' }),
        makeMeal({ id: 'm3', date: '2026-11-10', slot: 'comida', recipeId: 'r-almond' }),
      ];

      const issues = checkWeek({
        meals,
        recipes: [almondRecipe, salsaRecipe],
        profiles: [nora],
        diners: (meal) => (meal.recipeId === 'r-almond' ? ['n'] : ['n']),
      });

      const kinds = issues.map((i) => i.kind);
      // m1 (comida, almond) → allergen
      // m2 (cena, salsa) → review
      // m3 (comida, almond) → allergen + repeat
      expect(kinds).toEqual(['allergen', 'review', 'allergen', 'repeat']);
    });

    it('comidas sin recipeId o receta desconocida no generan avisos', () => {
      const meals: Meal[] = [
        makeMeal({ id: 'm1', date: '2026-11-09', slot: 'comida' }),
        makeMeal({ id: 'm2', date: '2026-11-09', slot: 'cena', recipeId: 'r-unknown' }),
      ];

      const issues = checkWeek({
        meals,
        recipes: [],
        profiles: [makeProfile('n', noraRestrictions)],
        diners: () => ['n'],
      });
      expect(issues).toHaveLength(0);
    });
  });

  describe('isRecipeAllowed', () => {
    it('falso si alguien tiene contains', () => {
      const recipe = makeRecipe({
        ingredients: [{ name: 'Almendras', qty: 50, unit: 'g' }],
      });
      expect(isRecipeAllowed(recipe, [noraRestrictions])).toBe(false);
    });

    it('verdadero si solo hay review', () => {
      const recipe = makeRecipe({
        ingredients: [{ name: 'Salsa de la casa', qty: 1, unit: 'porcion' }],
      });
      expect(isRecipeAllowed(recipe, [noraRestrictions])).toBe(true);
    });

    it('verdadero si no hay restricciones', () => {
      const recipe = makeRecipe({
        ingredients: [{ name: 'Almendras', qty: 50, unit: 'g' }],
      });
      expect(isRecipeAllowed(recipe, [])).toBe(true);
    });
  });
});
