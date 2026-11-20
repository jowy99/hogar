import type { Recipe, RecipeRevision } from './model';

export const MAX_REVISIONS = 20;

function iguales(prev: Recipe, next: Recipe): boolean {
  return (
    prev.name === next.name &&
    prev.servings === next.servings &&
    prev.minutes === next.minutes &&
    JSON.stringify(prev.ingredients) === JSON.stringify(next.ingredients) &&
    JSON.stringify(prev.steps) === JSON.stringify(next.steps)
  );
}

export function withRevision(prev: Recipe, next: Recipe, today: string): Recipe {
  const old = prev.revisions ?? [];

  if (iguales(prev, next)) {
    return old.length ? { ...next, revisions: old } : next;
  }

  if (old.length && old[old.length - 1].until === today) {
    return { ...next, revisions: old };
  }

  const snapshot: RecipeRevision = {
    version: prev.version,
    until: today,
    name: prev.name,
    servings: prev.servings,
    minutes: prev.minutes,
    ingredients: prev.ingredients,
    steps: prev.steps,
  };

  const updated = [...old, snapshot];
  if (updated.length > MAX_REVISIONS) {
    updated.splice(0, updated.length - MAX_REVISIONS);
  }

  return { ...next, revisions: updated };
}

export function recipeAt(recipe: Recipe, date: string): Recipe {
  const revisions = recipe.revisions;
  if (!revisions) return recipe;

  for (const rev of revisions) {
    if (date < rev.until) {
      return {
        ...recipe,
        name: rev.name,
        servings: rev.servings,
        minutes: rev.minutes,
        ingredients: rev.ingredients,
        steps: rev.steps,
        version: rev.version,
      };
    }
  }

  return recipe;
}

export function isOldVersion(recipe: Recipe, date: string): boolean {
  return recipeAt(recipe, date) !== recipe;
}
