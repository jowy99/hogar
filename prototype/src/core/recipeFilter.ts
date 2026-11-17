/** Filtrado y búsqueda de recetas (lógica pura). */

import { normalize } from './menuCheck';
import { dishKind } from './dishKind';
import type { Recipe } from './model';
import type { DietaryRestriction } from './model';

// isRecipeAllowed re-exportada desde menuCheck
import { isRecipeAllowed } from './menuCheck';

export type RecipeFilter = 'todas' | 'rapidas' | 'postres' | 'sin-alergenos';

export const FILTER_LABEL: Record<RecipeFilter, string> = {
  todas: 'Todas',
  rapidas: '< 30 min',
  postres: 'Postres',
  'sin-alergenos': 'Sin alérgenos de casa',
};

/** Busca palabras en nombre e ingredientes; aplica filtro; ordena por nombre. */
export function filterRecipes(
  recipes: Recipe[],
  opts: { query: string; filter: RecipeFilter; householdRestrictions: DietaryRestriction[][] },
): Recipe[] {
  const { query, filter, householdRestrictions } = opts;

  // Normalizar query: recortar y dividir por espacios
  const terms = normalize(query).split(/\s+/).filter((t) => t.length > 0);

  // Clonar para no mutar entrada
  const results = [...recipes];

  // 1. Búsqueda por palabras
  let filtered = terms.length === 0
    ? results
    : results.filter((r) => {
        const nameNorm = normalize(r.name);
        return terms.every((term) => {
          // ¿coincide en el nombre?
          if (nameNorm.includes(term)) return true;
          // ¿coincide en algún ingrediente?
          return r.ingredients.some((ing) => normalize(ing.name).includes(term));
        });
      });

  // 2. Filtro por tipo
  switch (filter) {
    case 'rapidas':
      filtered = filtered.filter((r) => r.minutes < 30);
      break;
    case 'postres':
      filtered = filtered.filter((r) => dishKind(r) === 'postre');
      break;
    case 'sin-alergenos':
      filtered = filtered.filter((r) => isRecipeAllowed(r, householdRestrictions));
      break;
    case 'todas':
      // no-op
      break;
  }

  // 3. Ordenar por nombre (español)
  filtered.sort((a, b) => a.name.localeCompare(b.name, 'es'));

  return filtered;
}
