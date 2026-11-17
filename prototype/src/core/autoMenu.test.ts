import { describe, expect, test } from 'vitest';
import { proposeWeek } from './autoMenu';
import type { AutoMenuInput } from './autoMenu';
import type { Meal, Recipe } from './model';

/* ── Datos ficticios ─────────────────────────────────────────────── */

const RECIPES: Recipe[] = [
  { id: 'r1', name: 'Lentejas', servings: 4, minutes: 40, ingredients: [{ name: 'Lentejas', qty: 1, unit: 'kg' }, { name: 'Zanahoria', qty: 1, unit: 'ud' }], steps: [], photoIds: [], version: 1 },
  { id: 'r2', name: 'Ensalada de nueces', servings: 2, minutes: 10, ingredients: [{ name: 'Nueces', qty: 1, unit: 'puñado' }, { name: 'Lechuga', qty: 1, unit: 'ud' }], steps: [], photoIds: [], version: 1 },
  { id: 'r3', name: 'Tortilla', servings: 4, minutes: 30, ingredients: [{ name: 'Huevo', qty: 4, unit: 'ud' }, { name: 'Patata', qty: 2, unit: 'ud' }], steps: [], photoIds: [], version: 1 },
  { id: 'r4', name: 'Crema de calabaza', servings: 4, minutes: 25, ingredients: [{ name: 'Calabaza', qty: 1, unit: 'kg' }, { name: 'Patata', qty: 1, unit: 'ud' }], steps: [], photoIds: [], version: 1 },
  { id: 'r5', name: 'Pasta al pesto', servings: 2, minutes: 20, ingredients: [{ name: 'Pasta', qty: 200, unit: 'g' }, { name: 'Pesto', qty: 50, unit: 'g' }], steps: [], photoIds: [], version: 1 },
];

const ANA_PROFILE = {
  id: 'p-ana',
  accountId: 'ana',
  restrictions: [],
  tastes: [
    { label: 'calabaza', sentiment: 'likes' as const, confirmed: true },
    { label: 'pasta', sentiment: 'likes' as const, confirmed: false },
  ],
  consentAt: '2026-01-01',
  version: 1,
};

const NORA_PROFILE = {
  id: 'p-nora',
  accountId: 'nora',
  restrictions: [{ kind: 'allergy' as const, label: 'Frutos secos', strict: true }],
  tastes: [],
  consentAt: '2026-01-01',
  version: 1,
};

const WEEKDAYS = ['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13'];
const THREE_DAYS = ['2026-11-09', '2026-11-10', '2026-11-11'];
const SLOTS: ('comida' | 'cena')[] = ['comida', 'cena'];

/* ── Pruebas ─────────────────────────────────────────────────────── */

describe('proposeWeek', () => {

  test('1. Nora alérgica a frutos secos → Ensalada de nueces nunca aparece', () => {
    const result = proposeWeek({
      weekDates: WEEKDAYS,
      slots: SLOTS,
      meals: [],
      recipes: RECIPES,
      profiles: [ANA_PROFILE, NORA_PROFILE],
      diners: ['ana', 'nora'],
      servings: 2,
    });

    const ensalada = result.proposals.find((p) => p.recipeId === 'r2');
    expect(ensalada).toBeUndefined();
    // 5 días × 2 franjas = 10 huecos; 4 permitidas → 4 propuestas, 6 gaps
    expect(result.proposals.length).toBe(4);
    expect(result.gaps.length).toBe(6);
  });

  test('1b. Sin Nora → Ensalada de nueces puede aparecer', () => {
    const result = proposeWeek({
      weekDates: WEEKDAYS,
      slots: SLOTS,
      meals: [],
      recipes: RECIPES,
      profiles: [ANA_PROFILE],
      diners: ['ana'],
      servings: 2,
    });

    const ensalada = result.proposals.find((p) => p.recipeId === 'r2');
    expect(ensalada).toBeDefined();
  });

  test('2. Comida existente el martes comida no se toca ni se rellena', () => {
    const existing: Meal = {
      id: 'm1', date: '2026-11-10', slot: 'comida',
      recipeId: 'r3', title: 'Tortilla', servings: 2, version: 1,
    };

    const result = proposeWeek({
      weekDates: WEEKDAYS,
      slots: SLOTS,
      meals: [existing],
      recipes: RECIPES,
      profiles: [ANA_PROFILE, NORA_PROFILE],
      diners: ['ana', 'nora'],
      servings: 2,
    });

    const martesComida = result.proposals.find(
      (p) => p.date === '2026-11-10' && p.slot === 'comida',
    );
    expect(martesComida).toBeUndefined();
    // 10 huecos - 1 existente = 9; 4 permitidas → 4 propuestas, 5 gaps
    // Tortilla ('r3') está en meals → usada, quedan 3 nuevas propuestas + 1 existente = 4 permitidas
    // pero como ya está asignada, solo 3 nuevas → 6 gaps
    expect(result.gaps.length).toBe(6);
  });

  test('3. Crema de calabaza sale primero (gusto confirmado); motivo "Le gusta a 1 persona(s)"', () => {
    const result = proposeWeek({
      weekDates: ['2026-11-09'],
      slots: ['comida'],
      meals: [],
      recipes: RECIPES,
      profiles: [ANA_PROFILE, NORA_PROFILE],
      diners: ['ana', 'nora'],
      servings: 2,
    });

    expect(result.proposals.length).toBe(1);
    expect(result.proposals[0].recipeId).toBe('r4');
    expect(result.proposals[0].title).toBe('Crema de calabaza');
    expect(result.proposals[0].reason).toBe('Le gusta a 1 persona');
  });

  test('4. 4 permitidas, 6 huecos → 4 propuestas, 2 gaps; con allowRepeat → 6', () => {
    const result = proposeWeek({
      weekDates: THREE_DAYS,
      slots: SLOTS,
      meals: [],
      recipes: RECIPES,
      profiles: [ANA_PROFILE, NORA_PROFILE],
      diners: ['ana', 'nora'],
      servings: 2,
    });

    expect(result.proposals.length).toBe(4);
    expect(result.gaps.length).toBe(2);
    expect(result.gaps[0].reason).toBe('No quedan recetas sin repetir esta semana');

    const withRepeat = proposeWeek({
      weekDates: THREE_DAYS,
      slots: SLOTS,
      meals: [],
      recipes: RECIPES,
      profiles: [ANA_PROFILE, NORA_PROFILE],
      diners: ['ana', 'nora'],
      servings: 2,
      allowRepeat: ['r3'],
    });

    expect(withRepeat.proposals.length).toBe(6);
    expect(withRepeat.gaps.length).toBe(0);
  });

  test('5. Lunes comida con dos recetas empatadas → gana la de menos minutos', () => {
    const anaSinMatch = {
      ...ANA_PROFILE,
      tastes: [{ label: 'chocolate', sentiment: 'likes' as const, confirmed: true }],
    };

    const result = proposeWeek({
      weekDates: ['2026-11-09'],
      slots: ['comida'],
      meals: [],
      recipes: RECIPES,
      profiles: [anaSinMatch],
      diners: ['ana'],
      servings: 2,
    });

    // Todas puntuación 0; desempate por minutos en lunes comida → Ensalada (10 min)
    expect(result.proposals[0].recipeId).toBe('r2');
    expect(result.proposals[0].title).toBe('Ensalada de nueces');
  });

  test('6. history con Lentejas → sale después que otra empatada', () => {
    const anaSinMatch = {
      ...ANA_PROFILE,
      tastes: [{ label: 'chocolate', sentiment: 'likes' as const, confirmed: true }],
    };

    const result = proposeWeek({
      weekDates: ['2026-11-09'],
      slots: ['comida'],
      meals: [],
      recipes: RECIPES,
      profiles: [anaSinMatch],
      diners: ['ana'],
      servings: 2,
      history: ['r1'],
    });

    // Lentejas tiene -1 por history → no gana
    expect(result.proposals[0].recipeId).not.toBe('r1');
    // Ensalada (0, 10 min) gana
    expect(result.proposals[0].recipeId).toBe('r2');
  });

  test('7. Determinista: misma entrada con recipes en otro orden → mismo resultado', () => {
    const base: AutoMenuInput = {
      weekDates: ['2026-11-09', '2026-11-10'],
      slots: ['comida'],
      meals: [],
      recipes: RECIPES,
      profiles: [ANA_PROFILE, NORA_PROFILE],
      diners: ['ana', 'nora'],
      servings: 2,
    };

    const r1 = proposeWeek(base);
    const r2 = proposeWeek({ ...base, recipes: [...RECIPES].reverse() });

    expect(r1.proposals).toEqual(r2.proposals);
    expect(r1.gaps).toEqual(r2.gaps);
  });

  test('3b. Ana con dos gustos confirmados "calabaza" y "crema" → "Le gusta a 1 persona"', () => {
    const anaDoble = {
      ...ANA_PROFILE,
      tastes: [
        { label: 'calabaza', sentiment: 'likes' as const, confirmed: true },
        { label: 'crema', sentiment: 'likes' as const, confirmed: true },
      ],
    };

    const result = proposeWeek({
      weekDates: ['2026-11-09'],
      slots: ['comida'],
      meals: [],
      recipes: RECIPES,
      profiles: [anaDoble, NORA_PROFILE],
      diners: ['ana'],
      servings: 2,
    });

    expect(result.proposals.length).toBe(1);
    expect(result.proposals[0].recipeId).toBe('r4');
    expect(result.proposals[0].reason).toBe('Le gusta a 1 persona');
  });

  test('3c. Ana y Leo con "calabaza" → "Le gusta a 2 personas"', () => {
    const leoProfile = {
      id: 'p-leo',
      accountId: 'leo',
      restrictions: [],
      tastes: [{ label: 'calabaza', sentiment: 'likes' as const, confirmed: true }],
      consentAt: '2026-01-01',
      version: 1,
    };

    const result = proposeWeek({
      weekDates: ['2026-11-09'],
      slots: ['comida'],
      meals: [],
      recipes: RECIPES,
      profiles: [ANA_PROFILE, leoProfile, NORA_PROFILE],
      diners: ['ana', 'leo'],
      servings: 2,
    });

    expect(result.proposals.length).toBe(1);
    expect(result.proposals[0].recipeId).toBe('r4');
    expect(result.proposals[0].reason).toBe('Le gusta a 2 personas');
  });

  test('8. Sin recetas permitidas → todo en gaps con motivo', () => {
    const nuttyRecipes: Recipe[] = RECIPES.map((r) => ({
      ...r,
      ingredients: [...r.ingredients, { name: 'Nueces', qty: 1, unit: 'g' }],
    }));

    const result = proposeWeek({
      weekDates: THREE_DAYS,
      slots: SLOTS,
      meals: [],
      recipes: nuttyRecipes,
      profiles: [NORA_PROFILE],
      diners: ['nora'],
      servings: 2,
    });

    expect(result.proposals.length).toBe(0);
    expect(result.gaps.length).toBe(6);
    expect(result.gaps[0].reason).toBe('Ninguna receta del recetario evita las restricciones de los comensales');
  });

  test('9. 5 recetas permitidas, 6 huecos, allowRepeat parcial → todas aparecen, una se repite', () => {
    const sinRestricciones = {
      id: 'p-test',
      accountId: 'test',
      restrictions: [],
      tastes: [],
      consentAt: '2026-01-01',
      version: 1,
    };

    const result = proposeWeek({
      weekDates: THREE_DAYS,
      slots: SLOTS,
      meals: [],
      recipes: RECIPES,
      profiles: [sinRestricciones],
      diners: ['test'],
      servings: 2,
      allowRepeat: ['r1', 'r2', 'r3'],
    });

    expect(result.proposals.length).toBe(6);
    expect(result.gaps.length).toBe(0);

    const counts = new Map<string, number>();
    for (const p of result.proposals) {
      counts.set(p.recipeId, (counts.get(p.recipeId) ?? 0) + 1);
    }
    // Con la corrección, las 5 recetas son candidatas; r2 (Ensalada, 10 min) se repite
    expect(counts.get('r2')).toBe(2);
    expect(counts.get('r1')).toBe(1);
    expect(counts.get('r3')).toBe(1);
    expect(counts.get('r4')).toBe(1);
    expect(counts.get('r5')).toBe(1);
  });

  test('10. allowRepeat: primera aparición sin motivo de repetición, segunda con él', () => {
    const result = proposeWeek({
      weekDates: THREE_DAYS,
      slots: SLOTS,
      meals: [],
      recipes: RECIPES,
      profiles: [NORA_PROFILE],
      diners: ['nora'],
      servings: 2,
      allowRepeat: ['r1', 'r2', 'r3'],
    });

    expect(result.proposals.length).toBe(6);

    // Contar apariciones para saber cuál es la primera y cuál la segunda
    const appearanceCount = new Map<string, number>();
    let tienePrimera = false;
    let tieneSegunda = false;

    for (const p of result.proposals) {
      const n = appearanceCount.get(p.recipeId) ?? 0;
      appearanceCount.set(p.recipeId, n + 1);
      if (n === 0) {
        // Primera aparición: motivo normal
        expect(p.reason).not.toBe('Se repite: no hay más recetas disponibles');
        tienePrimera = true;
      } else {
        // Segunda aparición: motivo de repetición
        expect(p.reason).toBe('Se repite: no hay más recetas disponibles');
        tieneSegunda = true;
      }
    }

    expect(tienePrimera).toBe(true);
    expect(tieneSegunda).toBe(true);
  });

  test('11. allowRepeat con una excepción: las demás recetas siguen siendo candidatas', () => {
    const sinRestricciones = {
      id: 'p-test',
      accountId: 'test',
      restrictions: [],
      tastes: [],
      consentAt: '2026-01-01',
      version: 1,
    };

    // 4 recetas permitidas (r1-r4, r5 tiene nueces y Nora las filtra), 6 huecos, allowRepeat: [r3]
    const result = proposeWeek({
      weekDates: THREE_DAYS,
      slots: SLOTS,
      meals: [],
      recipes: RECIPES,
      profiles: [ANA_PROFILE, NORA_PROFILE, sinRestricciones],
      diners: ['ana', 'nora', 'test'],
      servings: 2,
      allowRepeat: ['r3'],
    });

    // Las 4 permitidas + r3 repetida 3 veces = 6 propuestas
    expect(result.proposals.length).toBe(6);
    expect(result.gaps.length).toBe(0);

    const counts = new Map<string, number>();
    for (const p of result.proposals) {
      counts.set(p.recipeId, (counts.get(p.recipeId) ?? 0) + 1);
    }
    // r3 (tortilla) se repite 3 veces; r1, r2, r4 una vez cada una
    expect(counts.get('r3')).toBe(3);
    expect(counts.get('r1')).toBe(1);
    expect(counts.get('r4')).toBe(1);
    // r5 (Pasta al pesto) no tiene restricción de Nora pero sí r2 (Ensalada de nueces) → 4 permitidas: r1, r3, r4, r5
    // Pero espera: NORA es alérgica a frutos secos → r2 queda fuera. sinRestricciones no añade restricciones.
    // Permitidas: r1 (Lentejas), r3 (Tortilla), r4 (Crema), r5 (Pasta) → 4 recetas
    // allowRepeat: [r3] → r3 se puede repetir, las otras una vez → 4 + 2 = 6
    // Contemos realmente:
    const allowedIds = ['r1', 'r3', 'r4', 'r5'];
    for (const id of allowedIds) {
      expect(counts.has(id)).toBe(true);
    }
  });

  test('13. comida de semana anterior con receta A no impide proponer A esta semana', () => {
    const sinRestricciones = {
      id: 'p-test',
      accountId: 'test',
      restrictions: [],
      tastes: [],
      consentAt: '2026-01-01',
      version: 1,
    };

    // Comida de la semana anterior (6 de noviembre) con r1
    const anterior: Meal = {
      id: 'm-prev',
      date: '2026-11-06',
      slot: 'comida',
      recipeId: 'r1',
      title: 'Lentejas',
      servings: 2,
      version: 1,
    };

    const result = proposeWeek({
      weekDates: THREE_DAYS,
      slots: SLOTS,
      meals: [anterior],
      recipes: RECIPES,
      profiles: [sinRestricciones],
      diners: ['test'],
      servings: 2,
    });

    // r1 no debería estar contada como usada esta semana → debe aparecer entre las propuestas
    const lentejas = result.proposals.find((p) => p.recipeId === 'r1');
    expect(lentejas).toBeDefined();
  });

  test('12. allowRepeat vacío o ausente → ninguna receta se repite', () => {
    const sinRestricciones = {
      id: 'p-test',
      accountId: 'test',
      restrictions: [],
      tastes: [],
      consentAt: '2026-01-01',
      version: 1,
    };

    // allowRepeat ausente
    const result1 = proposeWeek({
      weekDates: THREE_DAYS,
      slots: SLOTS,
      meals: [],
      recipes: RECIPES,
      profiles: [sinRestricciones],
      diners: ['test'],
      servings: 2,
    });

    expect(result1.proposals.length).toBe(5); // 5 recetas permitidas, 6 huecos → 5 únicas + 1 gap
    expect(result1.gaps.length).toBe(1);

    const counts1 = new Map<string, number>();
    for (const p of result1.proposals) {
      counts1.set(p.recipeId, (counts1.get(p.recipeId) ?? 0) + 1);
    }
    for (const c of counts1.values()) {
      expect(c).toBe(1);
    }

    // allowRepeat explícitamente vacío
    const result2 = proposeWeek({
      weekDates: THREE_DAYS,
      slots: SLOTS,
      meals: [],
      recipes: RECIPES,
      profiles: [sinRestricciones],
      diners: ['test'],
      servings: 2,
      allowRepeat: [],
    });

    expect(result2.proposals.length).toBe(5);
    expect(result2.gaps.length).toBe(1);

    const counts2 = new Map<string, number>();
    for (const p of result2.proposals) {
      counts2.set(p.recipeId, (counts2.get(p.recipeId) ?? 0) + 1);
    }
    for (const c of counts2.values()) {
      expect(c).toBe(1);
    }
  });

});
