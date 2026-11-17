/** Revisión de alérgenos y repetición en el menú del dispositivo. */

import type {
  Recipe,
  Meal,
  DietaryRestriction,
  MemberProfile,
} from './model';

/* ------------------------------------------------------------------ */
/*  1. Diccionario                                                     */
/* ------------------------------------------------------------------ */

export const ALLERGEN_KEYWORDS: Record<string, string[]> = {
  'frutos secos': [
    'almendra', 'avellana', 'nuez', 'nueces', 'anacardo',
    'pistacho', 'piñon', 'pecana', 'macadamia',
  ],
  'cacahuete': ['cacahuete', 'mani'],
  'gluten': [
    'trigo', 'harina', 'pan', 'pasta', 'cebada',
    'centeno', 'avena', 'cuscus', 'seitan',
  ],
  'lactosa': ['leche', 'nata', 'queso', 'mantequilla', 'yogur'],
  'leche': ['leche', 'nata', 'queso', 'mantequilla', 'yogur'],
  'huevo': ['huevo', 'mayonesa'],
  'marisco': [
    'gamba', 'langostino', 'mejillon', 'almeja',
    'calamar', 'sepia', 'cigala',
  ],
  'pescado': [
    'merluza', 'bacalao', 'atun', 'salmon',
    'sardina', 'anchoa', 'boqueron',
  ],
  'soja': ['soja', 'tofu'],
  'sesamo': ['sesamo', 'tahini'],
  'apio': ['apio'],
  'mostaza': ['mostaza'],
};

export const AMBIGUOUS_KEYWORDS = [
  'salsa', 'caldo', 'pan rallado', 'especias', 'aliño',
  'pesto', 'bechamel', 'rebozado', 'preparado',
];

/* ------------------------------------------------------------------ */
/*  2. normalize                                                       */
/* ------------------------------------------------------------------ */

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();
}

/* ------------------------------------------------------------------ */
/*  3. checkRecipe                                                     */
/* ------------------------------------------------------------------ */

export interface RecipeFinding {
  kind: 'contains' | 'review';
  restriction: string;
  ingredient: string;
  message: string;
}

export function checkRecipe(
  recipe: Recipe,
  restrictions: DietaryRestriction[],
): RecipeFinding[] {
  const findings: RecipeFinding[] = [];

  for (const restriction of restrictions) {
    const normalizedLabel = normalize(restriction.label);
    const keywords = ALLERGEN_KEYWORDS[normalizedLabel];

    const keywordsToCheck = keywords ?? [normalizedLabel];

    for (const ingredient of recipe.ingredients) {
      const normIngredient = normalize(ingredient.name);
      const words = normIngredient.split(/\s+/);

      let foundContains = false;

      for (const keyword of keywordsToCheck) {
        const normKeyword = normalize(keyword);
        for (const word of words) {
          if (
            word === normKeyword ||
            (word.startsWith(normKeyword) && word.length - normKeyword.length <= 2)
          ) {
            foundContains = true;
            break;
          }
        }
        if (foundContains) break;
      }

      if (foundContains) {
        findings.push({
          kind: 'contains',
          restriction: restriction.label,
          ingredient: ingredient.name,
          message: `Contiene ${ingredient.name} (${restriction.label})`,
        });
        continue;
      }

      // Ambiguous check
      for (const ambig of AMBIGUOUS_KEYWORDS) {
        if (normIngredient.includes(ambig)) {
          findings.push({
            kind: 'review',
            restriction: restriction.label,
            ingredient: ingredient.name,
            message: `Revisar ${ingredient.name}: puede contener ${restriction.label}`,
          });
          break;
        }
      }
    }
  }

  return findings;
}

/* ------------------------------------------------------------------ */
/*  4. checkWeek                                                       */
/* ------------------------------------------------------------------ */

export interface MenuIssue {
  kind: 'allergen' | 'review' | 'repeat';
  mealId: string;
  accountId?: string;
  finding?: RecipeFinding;
  recipeId?: string;
  firstMealId?: string;
  message?: string;
}

export interface WeekInput {
  meals: Meal[];
  recipes: Recipe[];
  profiles: MemberProfile[];
  diners: (meal: Meal) => string[];
  allowRepeat?: string[];
}

export type MenuIssueKind = MenuIssue['kind'];

export function checkWeek(input: WeekInput): MenuIssue[] {
  const { meals, recipes, profiles, diners, allowRepeat = [] } = input;

  const recipeMap = new Map<string, Recipe>();
  for (const r of recipes) recipeMap.set(r.id, r);

  const profileByAccount = new Map<string, MemberProfile>();
  for (const p of profiles) profileByAccount.set(p.accountId, p);

  const findings: (MenuIssue & { _idx: number })[] = [];

  // Sort meals by date, then comida before cena
  const SLOT_ORDER: Record<string, number> = { comida: 0, cena: 1 };
  const sorted = [...meals].sort((a, b) => {
    if (a.date < b.date) return -1;
    if (a.date > b.date) return 1;
    return (SLOT_ORDER[a.slot] ?? 0) - (SLOT_ORDER[b.slot] ?? 0);
  });

  for (let idx = 0; idx < sorted.length; idx++) {
    const meal = sorted[idx];
    if (!meal.recipeId) continue;
    const recipe = recipeMap.get(meal.recipeId);
    if (!recipe) continue;

    const accountIds = diners(meal);
    for (const accountId of accountIds) {
      const profile = profileByAccount.get(accountId);
      if (!profile) continue;

      const findingsForPerson = checkRecipe(recipe, profile.restrictions);
      for (const f of findingsForPerson) {
        findings.push({
          _idx: idx,
          kind: f.kind === 'contains' ? 'allergen' : 'review',
          mealId: meal.id,
          accountId,
          finding: f,
        });
      }
    }
  }

  // Repeat detection
  const seen = new Map<string, Meal>();
  for (let rIdx = 0; rIdx < sorted.length; rIdx++) {
    const meal = sorted[rIdx];
    if (!meal.recipeId) continue;
    if (allowRepeat.includes(meal.recipeId)) continue;

    const first = seen.get(meal.recipeId);
    if (first) {
      const recipe = recipeMap.get(meal.recipeId);
      findings.push({
        _idx: rIdx,
        kind: 'repeat',
        mealId: meal.id,
        recipeId: meal.recipeId,
        firstMealId: first.id,
        message: `${recipe?.name ?? meal.recipeId} ya está el ${dayName(first.date)}`,
      });
    } else {
      seen.set(meal.recipeId, meal);
    }
  }

  // Stable sort: meal order, then kind order (allergen < review < repeat)
  const kindOrder: Record<MenuIssueKind, number> = {
    allergen: 0,
    review: 1,
    repeat: 2,
  };

  findings.sort((a, b) => {
    if (a._idx !== b._idx) return a._idx - b._idx;
    return kindOrder[a.kind] - kindOrder[b.kind];
  });

  return findings.map(({ _idx, ...rest }) => rest);
}

function dayName(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00Z');
  const names = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  return names[d.getUTCDay()];
}

/* ------------------------------------------------------------------ */
/*  5. isRecipeAllowed                                                 */
/* ------------------------------------------------------------------ */

export function isRecipeAllowed(
  recipe: Recipe,
  restrictionsOfAll: DietaryRestriction[][],
): boolean {
  for (const restrictions of restrictionsOfAll) {
    const findings = checkRecipe(recipe, restrictions);
    if (findings.some((f) => f.kind === 'contains')) {
      return false;
    }
  }
  return true;
}
