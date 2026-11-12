import type { Meal, MealSuggestion } from './model';
import type { HouseholdRole } from './audience';

export function canModerate(role: HouseholdRole): boolean {
  return role === 'admin' || role === 'adult';
}

export function canWithdraw(s: MealSuggestion, accountId: string): boolean {
  return s.proposedBy === accountId && s.status === 'pending';
}

export function newSuggestion(
  meal: Meal,
  proposedBy: string,
  title: string,
  recipeId: string | null,
  id: string,
): MealSuggestion {
  const trimmed = title.trim();
  if (trimmed.length === 0) {
    throw new Error('Escribe qué plato propones.');
  }
  return {
    id,
    mealId: meal.id,
    proposedBy,
    title: trimmed,
    recipeId,
    basedOnVersion: meal.version,
    status: 'pending',
    reply: null,
    version: 1,
  };
}

export function acceptOutcome(
  meal: Meal,
  _s: MealSuggestion,
):
  | { kind: 'apply'; mealPatch: { title: string; recipeId: string | undefined }; suggestionPatch: { status: 'accepted' } }
  | { kind: 'needs_review'; reason: string } {
  if (meal.version !== _s.basedOnVersion) {
    return {
      kind: 'needs_review',
      reason: 'La comida cambió desde que se sugirió. Revísala antes de aceptar.',
    };
  }
  return {
    kind: 'apply',
    mealPatch: {
      title: _s.title,
      recipeId: _s.recipeId ?? undefined,
    },
    suggestionPatch: {
      status: 'accepted',
    },
  };
}

export function respond(
  _s: MealSuggestion,
  action: 'dismiss' | 'more' | 'reply',
  text?: string,
): { status: MealSuggestion['status']; reply: string | null } {
  let status: MealSuggestion['status'];
  switch (action) {
    case 'dismiss':
      status = 'dismissed';
      break;
    case 'more':
      status = 'more_requested';
      break;
    case 'reply':
      status = 'pending';
      break;
  }

  // El texto acompaña a cualquier respuesta (p. ej. el motivo de descartar); solo «responder» lo exige.
  const trimmed = (text ?? '').trim();
  if (action === 'reply' && trimmed.length === 0) throw new Error('Escribe la respuesta.');
  if (trimmed.length > 280) throw new Error('La respuesta no puede pasar de 280 caracteres.');
  const reply = trimmed.length === 0 ? null : trimmed;

  return { status, reply };
}

export function pendingFor(mealId: string, all: MealSuggestion[]): MealSuggestion[] {
  return all.filter((s) => s.mealId === mealId && (s.status === 'pending' || s.status === 'more_requested'));
}
