/** Plantillas de semana para el menú. Lógica pura, sin React. */

import type { Meal } from './model';

export interface TemplateMeal {
  weekday: number;
  slot: 'comida' | 'cena';
  title: string;
  servings: number;
  recipeId?: string;
  kind?: 'cocinar' | 'sobras' | 'fuera';
  dessertRecipeId?: string;
  attendees?: string[];
}

export interface WeekTemplate {
  name: string;
  meals: TemplateMeal[];
}

export type NewMeal = Omit<Meal, 'id' | 'version'>;

/** Extrae una plantilla de comidas de una semana. */
export function templateFromWeek(
  name: string,
  weekDates: string[],
  meals: Meal[],
): WeekTemplate {
  const dateIndex = new Map<string, number>();
  weekDates.forEach((d, i) => dateIndex.set(d, i));

  const mapped: TemplateMeal[] = [];
  for (const meal of meals) {
    const idx = dateIndex.get(meal.date);
    if (idx === undefined) continue;
    const entry: TemplateMeal = {
      weekday: idx,
      slot: meal.slot,
      title: meal.title,
      servings: meal.servings,
    };
    if (meal.recipeId !== undefined) entry.recipeId = meal.recipeId;
    if (meal.kind !== undefined) entry.kind = meal.kind;
    if (meal.dessertRecipeId !== undefined) entry.dessertRecipeId = meal.dessertRecipeId;
    if (meal.attendees !== undefined) entry.attendees = meal.attendees;
    mapped.push(entry);
  }

  mapped.sort((a, b) => {
    if (a.weekday !== b.weekday) return a.weekday - b.weekday;
    return (a.slot === 'comida' ? 0 : 1) - (b.slot === 'comida' ? 0 : 1);
  });

  const trimmed = name.trim();
  return {
    name: trimmed || 'Mi semana',
    meals: mapped,
  };
}

/** Resultado de aplicar una plantilla sobre una semana. */
export interface ApplyResult {
  create: NewMeal[];
  replace: { meal: Meal; with: NewMeal }[];
  skipped: { date: string; slot: 'comida' | 'cena'; existingTitle: string }[];
}

/** Aplica una plantilla de semana a las fechas dadas. */
export function applyTemplate(
  t: WeekTemplate,
  weekDates: string[],
  existing: Meal[],
  opts?: { replace?: boolean },
): ApplyResult {
  const result: ApplyResult = { create: [], replace: [], skipped: [] };
  const replace = opts?.replace === true;

  const byDateSlot = new Map<string, Meal>();
  for (const meal of existing) {
    byDateSlot.set(`${meal.date}:${meal.slot}`, meal);
  }

  for (const tm of t.meals) {
    const date = weekDates[tm.weekday];
    if (date === undefined) continue;

    const key = `${date}:${tm.slot}`;
    const existingMeal = byDateSlot.get(key);

    if (!existingMeal) {
      const newMeal: NewMeal = {
        date,
        slot: tm.slot,
        title: tm.title,
        servings: tm.servings,
      };
      if (tm.recipeId !== undefined) newMeal.recipeId = tm.recipeId;
      if (tm.kind !== undefined) newMeal.kind = tm.kind;
      if (tm.dessertRecipeId !== undefined) newMeal.dessertRecipeId = tm.dessertRecipeId;
      if (tm.attendees !== undefined) newMeal.attendees = tm.attendees;
      result.create.push(newMeal);
    } else if (replace) {
      const withMeal: NewMeal = {
        date,
        slot: tm.slot,
        title: tm.title,
        servings: tm.servings,
      };
      if (tm.recipeId !== undefined) withMeal.recipeId = tm.recipeId;
      if (tm.kind !== undefined) withMeal.kind = tm.kind;
      if (tm.dessertRecipeId !== undefined) withMeal.dessertRecipeId = tm.dessertRecipeId;
      if (tm.attendees !== undefined) withMeal.attendees = tm.attendees;
      result.replace.push({ meal: existingMeal, with: withMeal });
    } else {
      result.skipped.push({ date, slot: tm.slot, existingTitle: existingMeal.title });
    }
  }

  return result;
}
