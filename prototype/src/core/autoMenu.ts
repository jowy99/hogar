/** Propuesta automática de menú semanal (sin IA). */

import type { Recipe, Meal, MemberProfile, DietaryRestriction } from './model';
import { isRecipeAllowed, normalize } from './menuCheck';

/* ------------------------------------------------------------------ */
/*  Tipos                                                              */
/* ------------------------------------------------------------------ */

export interface AutoMenuInput {
  weekDates: string[];
  slots: ('comida' | 'cena')[];
  meals: Meal[];
  recipes: Recipe[];
  profiles: MemberProfile[];
  diners: string[];
  servings: number;
  allowRepeat?: string[];
  history?: string[];
}

export interface AutoMenuProposal {
  date: string;
  slot: 'comida' | 'cena';
  recipeId: string;
  title: string;
  servings: number;
  reason: string;
}

export interface AutoMenuGap {
  date: string;
  slot: 'comida' | 'cena';
  reason: string;
}

export interface AutoMenuResult {
  proposals: AutoMenuProposal[];
  gaps: AutoMenuGap[];
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function isWeekdayComida(date: string, slot: string): boolean {
  if (slot !== 'comida') return false;
  const d = new Date(date + 'T00:00:00Z');
  const day = d.getUTCDay();
  return day >= 1 && day <= 5;
}

/* ------------------------------------------------------------------ */
/*  Propuesta automática                                                 */
/* ------------------------------------------------------------------ */

export function proposeWeek(input: AutoMenuInput): AutoMenuResult {
  const {
    weekDates,
    slots,
    meals,
    recipes,
    profiles,
    diners,
    servings,
    allowRepeat = [],
    history = [],
  } = input;

  // 1. Huecos: combinaciones fecha × franja sin comida existente
  const existingByDateSlot = new Map<string, string>();
  for (const m of meals) {
    existingByDateSlot.set(`${m.date}::${m.slot}`, m.id);
  }

  const gaps: Array<{ date: string; slot: 'comida' | 'cena' }> = [];
  for (const date of weekDates) {
    for (const slot of slots) {
      if (!existingByDateSlot.has(`${date}::${slot}`)) {
        gaps.push({ date, slot });
      }
    }
  }

  // 2. Recetas permitidas (respetan restricciones de todos los diners con perfil)
  const profileByAccount = new Map<string, MemberProfile>();
  for (const p of profiles) profileByAccount.set(p.accountId, p);

  const profileRestrictions: DietaryRestriction[][] = [];
  for (const accountId of diners) {
    const profile = profileByAccount.get(accountId);
    if (profile && profile.restrictions.length > 0) {
      profileRestrictions.push(profile.restrictions);
    }
  }

  const allowedRecipes: Recipe[] = [];
  for (const r of recipes) {
    if (isRecipeAllowed(r, profileRestrictions)) {
      allowedRecipes.push(r);
    }
  }

  if (allowedRecipes.length === 0) {
    return {
      proposals: [],
      gaps: gaps.map((g) => ({
        ...g,
        reason: 'Ninguna receta del recetario evita las restricciones de los comensales',
      })),
    };
  }

  // 3. Puntuación de cada receta permitida
  function score(recipe: Recipe): number {
    let total = 0;

    for (const accountId of diners) {
      const profile = profileByAccount.get(accountId);
      if (!profile) continue;

      for (const taste of profile.tastes) {
        if (!taste.confirmed) continue;
        if (tasteMatches(recipe, taste.label)) {
          total += taste.sentiment === 'likes' ? 2 : -3;
        }
      }
    }

    for (const h of history) {
      if (h === recipe.id) total -= 1;
    }

    return total;
  }

  const scores = new Map<string, number>();
  for (const r of allowedRecipes) {
    scores.set(r.id, score(r));
  }

  // 4. Asignar recetas a huecos
  // 6. Motivo (helper compartido)
  function tasteMatches(recipe: Recipe, label: string): boolean {
    const normLabel = normalize(label);
    const normName = normalize(recipe.name);
    if (normName.includes(normLabel)) return true;
    return recipe.ingredients.some((i) => normalize(i.name).includes(normLabel));
  }
  const resultProposals: AutoMenuProposal[] = [];
  const resultGaps: AutoMenuGap[] = [];
  const weekSet = new Set(weekDates);
  const usedCount = new Map<string, number>();
  for (const m of meals) {
    if (m.recipeId && weekSet.has(m.date)) {
      usedCount.set(m.recipeId, (usedCount.get(m.recipeId) ?? 0) + 1);
    }
  }
  const allowRepeatSet = new Set(allowRepeat);

  for (const gap of gaps) {
    const available = allowedRecipes.filter((r) =>
      (usedCount.get(r.id) ?? 0) === 0 || allowRepeatSet.has(r.id),
    );

    if (available.length === 0) {
      resultGaps.push({
        ...gap,
        reason: 'No quedan recetas sin repetir esta semana',
      });
      continue;
    }

    const sorted = available.slice().sort((a, b) => {
      const countA = usedCount.get(a.id) ?? 0;
      const countB = usedCount.get(b.id) ?? 0;
      if (countA !== countB) return countA - countB;

      const scoreDiff = scores.get(b.id)! - scores.get(a.id)!;
      if (scoreDiff !== 0) return scoreDiff;

      if (isWeekdayComida(gap.date, gap.slot)) {
        if (a.minutes !== b.minutes) return a.minutes - b.minutes;
      }

      if (a.name < b.name) return -1;
      if (a.name > b.name) return 1;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });

    const chosen = sorted[0];
    usedCount.set(chosen.id, (usedCount.get(chosen.id) ?? 0) + 1);

    // 6. Motivo: cuenta personas distintas con al menos un gusto likes confirmado
    let likesCount = 0;
    for (const accountId of diners) {
      const profile = profileByAccount.get(accountId);
      if (!profile) continue;
      const hasMatch = profile.tastes.some(
        (t) => t.confirmed && t.sentiment === 'likes' && tasteMatches(chosen, t.label),
      );
      if (hasMatch) likesCount++;
    }

    let reason = 'Disponible en el recetario';
    const wasAlreadyUsed = (usedCount.get(chosen.id) ?? 0) > 1;
    if (wasAlreadyUsed) {
      reason = 'Se repite: no hay más recetas disponibles';
    } else if (likesCount > 0) {
      reason = likesCount === 1 ? 'Le gusta a 1 persona' : `Le gusta a ${likesCount} personas`;
    } else if (!history.includes(chosen.id)) {
      reason = 'No se ha usado recientemente';
    }

    resultProposals.push({
      date: gap.date,
      slot: gap.slot,
      recipeId: chosen.id,
      title: chosen.name,
      servings,
      reason,
    });
  }

  return { proposals: resultProposals, gaps: resultGaps };
}
