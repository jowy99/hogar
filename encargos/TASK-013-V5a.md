# TASK-013 (V5a) · Búsqueda y filtros del recetario

Actúas como **agente de frontend**. Crea SOLO `prototype/src/core/recipeFilter.ts` y `prototype/src/core/recipeFilter.test.ts`. Lógica pura, sin React. No leas otros archivos.

**Si una prueba falla, corrige el código: nunca cambies la aserción para que pase.**

## Lo que ya existe (impórtalo)
```ts
// './model': Recipe = { id; name; servings; minutes; ingredients: { name; qty; unit }[]; steps: string[]; photoIds; version }
//            DietaryRestriction = { kind; label; strict }
// './menuCheck': normalize(s: string): string; isRecipeAllowed(recipe, restrictionsOfAll: DietaryRestriction[][]): boolean
// './dishKind': dishKind(recipe): DishKind   ('sopa' | 'ensalada' | ... | 'postre' | 'otro')
```

## API
```ts
export type RecipeFilter = 'todas' | 'rapidas' | 'postres' | 'sin-alergenos'
export const FILTER_LABEL: Record<RecipeFilter, string>   // 'Todas', '< 30 min', 'Postres', 'Sin alérgenos de casa'
export function filterRecipes(recipes: Recipe[], opts: { query: string; filter: RecipeFilter; householdRestrictions: DietaryRestriction[][] }): Recipe[]
```
- **Búsqueda**: `query` normalizado y recortado; vacío → no filtra. Si no, cada palabra de la búsqueda (separadas por espacios) debe aparecer en el nombre normalizado **o** en algún ingrediente normalizado. «tortilla patata» encuentra «Tortilla de patatas».
- **Filtro**: `rapidas` → `minutes < 30`; `postres` → `dishKind(r) === 'postre'`; `sin-alergenos` → `isRecipeAllowed(r, householdRestrictions)`; `todas` → todas.
- **Orden del resultado**: por `name` con `localeCompare(b, 'es')`. No mutes el array de entrada.

## Pruebas
Recetas: «Tortilla de patatas» (30 min), «Gazpacho andaluz» (15 min, ingrediente «Pepino»), «Flan de huevo» (45 min), «Ensalada de nueces» (10 min, ingrediente «Nueces»). Restricción de la casa: Frutos secos.
- `query: 'pepino'` → Gazpacho (busca en ingredientes).
- `query: 'TORTILLA patata'` → Tortilla.
- `query: '  '` → las 4, en orden alfabético (Ensalada, Flan, Gazpacho, Tortilla).
- `rapidas` → Ensalada y Gazpacho (Tortilla con 30 no entra).
- `postres` → Flan.
- `sin-alergenos` → todas menos Ensalada de nueces.
- Búsqueda y filtro combinados: `query: 'de'` + `rapidas` → Ensalada de nueces.
- El array de entrada no cambia de orden.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): tipos con `npm --prefix prototype run build 2>&1 | tail -20`; pruebas con `npm --prefix prototype test -- src/core/recipeFilter.test.ts 2>&1 | tail -30`. Repite hasta que pasen.
