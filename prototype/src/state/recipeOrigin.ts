/** Pantalla desde la que se abrió una receta, para que «Volver» lleve allí. */
export type RecipeOrigin = 'hoy' | 'menu' | 'recetas'

export const ORIGIN_LABEL: Record<RecipeOrigin, string> = { hoy: 'Hoy', menu: 'Menú', recetas: 'Recetas' }
const KEY = 'receta-origen'

export function openRecipe(id: string, origin: RecipeOrigin, date?: string) {
  try { sessionStorage.setItem(KEY, origin) } catch { /* sin almacenamiento: se vuelve a Recetas */ }
  location.hash = `recetas/${id}${date ? `@${date}` : ''}`
}

export function recipeOrigin(): RecipeOrigin {
  try {
    const v = sessionStorage.getItem(KEY)
    return v === 'hoy' || v === 'menu' ? v : 'recetas'
  } catch { return 'recetas' }
}
