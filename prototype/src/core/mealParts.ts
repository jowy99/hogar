import type { Meal } from './model'

export const mealKind = (m: Meal): 'cocinar' | 'sobras' | 'fuera' => m.kind ?? 'cocinar'

export const mealAttendees = (m: Meal, memberIds: string[]): string[] =>
  m.attendees && m.attendees.length > 0
    ? m.attendees.filter((id) => memberIds.includes(id))
    : memberIds

/** Recetas que se cocinan en esta comida: principal y postre. Sobras y comer fuera no cocinan nada. */
export const cookedRecipeIds = (m: Meal): string[] =>
  mealKind(m) !== 'cocinar'
    ? []
    : [m.recipeId, m.dessertRecipeId].filter((x): x is string => !!x)

export const KIND_LABEL = { cocinar: 'Cocinar', sobras: 'Sobras', fuera: 'Comer fuera' } as const
