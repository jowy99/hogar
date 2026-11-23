import type { Meal } from './model'

/** Devuelve los cambios necesarios para mover una comida a un hueco. */
export function moveMeal(
  meals: Meal[],
  id: string,
  date: string,
  slot: 'comida' | 'cena',
): { meal: Meal; patch: { date: string; slot: 'comida' | 'cena' } }[] {
  const meal = meals.find((m) => m.id === id)
  if (!meal) return []
  if (meal.date === date && meal.slot === slot) return []

  const occupant = meals.find((m) => m.date === date && m.slot === slot)
  if (!occupant) return [{ meal, patch: { date, slot } }]

  if (occupant.id === id) return []

  return [
    { meal, patch: { date, slot } },
    { meal: occupant, patch: { date: meal.date, slot: meal.slot } },
  ]
}
