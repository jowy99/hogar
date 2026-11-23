# TASK-020 (U3) · Volver de una receta al sitio de origen

1. Crea `prototype/src/state/recipeOrigin.ts` con EXACTAMENTE:
```ts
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
```
2. `prototype/src/App.tsx`: en `<MenuScreen onOpenRecipe={…} />` usa `onOpenRecipe={(id) => openRecipe(id, 'menu')}` e importa `openRecipe` de `./state/recipeOrigin`. Si `onOpenRecipe` recibe un id que ya lleva `@fecha`, sigue funcionando sin cambios.
3. `prototype/src/screens/HoyScreen.tsx`: sustituye `location.hash = \`recetas/${recipe.id}\`` por `openRecipe(recipe.id, 'hoy')` y `location.hash = \`recetas/${m.recipeId}@${m.date}\`` por `openRecipe(m.recipeId!, 'hoy', m.date)`. Importa de `../state/recipeOrigin`.
4. `prototype/src/screens/RecetasScreen.tsx` (lee solo líneas 1-130):
   - en el `onOpen` de `RecipeCard` y en `onCreated`, usa `openRecipe(recipe.id, 'recetas')` / `openRecipe(id, 'recetas')`.
   - `const handleBack = () => { location.hash = 'recetas' }` pasa a `const origin = recipeOrigin()` y `const handleBack = () => { location.hash = origin }`.
   - en el botón de volver, `label="Recetas"` pasa a `label={ORIGIN_LABEL[origin]}`.
   No cambies el enlace «Ver la versión actual».

Comprueba con `npm --prefix prototype run check`. Si una prueba falla, corrige el código, nunca la aserción. Resume en 4 líneas.
