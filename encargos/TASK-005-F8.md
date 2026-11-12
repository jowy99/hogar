# TASK-005 (F8) · Compra prevista desde el menú (REQ-03)

Actúas como **agente de frontend**. Crea SOLO dos archivos nuevos: `prototype/src/core/shopping.ts` y `prototype/src/core/shopping.test.ts`. Lógica pura: sin React, sin DOM y sin IndexedDB. No leas archivos largos: lo que necesitas está aquí.

## Tipos (ya existen en `prototype/src/core/model.ts`; impórtalos con `import type`)
```ts
interface RecipeIngredient { name: string; qty: number; unit: string }
interface Recipe { id: string; name: string; servings: number; minutes: number; ingredients: RecipeIngredient[]; steps: string[]; photoIds: string[]; version: number }
interface Meal { id: string; date: string; slot: 'comida' | 'cena'; recipeId?: string; title: string; servings: number; version: number }
interface ShoppingItem { id: string; name: string; qty: number; unit: string; purchased: boolean; source: 'manual' | 'menu'; review?: string; version: number }
```

## Qué escribir
1. `export interface PlannedNeed { key: string; name: string; qty: number; unit: string; review: string | null }`
2. `export function normalizeUnit(unit: string): { unit: string; factor: number } | null`
   - `g` → `{ unit: 'g', factor: 1 }`; `kg` → `{ unit: 'g', factor: 1000 }`;
   - `ml` → `{ unit: 'ml', factor: 1 }`; `l`, `litro` y `litros` → `{ unit: 'ml', factor: 1000 }`;
   - `unidad` y `unidades` → `{ unit: 'unidad', factor: 1 }`; `diente` y `dientes` → `{ unit: 'diente', factor: 1 }`;
   - `cucharada` y `cucharadas` → `{ unit: 'cucharada', factor: 1 }`;
   - cualquier otra (`pizca`, `aforro`, `al gusto`, `''`…) → `null`, que significa «no medible»;
   - no distingue mayúsculas y quita los espacios de los extremos.
3. `export function planShopping(meals: Meal[], recipes: Recipe[]): PlannedNeed[]`
   - Para cada comida con `recipeId` que exista en `recipes`, escala cada ingrediente: `qty * meal.servings / recipe.servings`.
   - Agrupa por nombre normalizado (minúsculas, sin espacios en los extremos) **y** unidad normalizada, sumando en la unidad base.
   - `key` = `` `${nombre normalizado}|${unidad base}` ``. Para los no medibles, la unidad base es la original en minúsculas.
   - `qty` se redondea: `g` y `ml` al múltiplo de 10 superior; el resto, al entero superior.
   - `review`:
     - unidad no medible → `'Cantidad orientativa'`;
     - si el mismo nombre aparece con dos unidades base distintas, cada una de esas líneas → `'Unidades distintas: revisa la cantidad'`;
     - `qty <= 0` en la receta → `'Falta la cantidad'`;
     - si no, `null`.
   - `name` conserva la primera forma escrita en las recetas.
   - Las comidas sin receta o cuya receta no está se ignoran.
   - Devuelve el resultado ordenado por `name`.
4. `export function mergeShoppingList(current: ShoppingItem[], needs: PlannedNeed[]): { create: Omit<ShoppingItem, 'id' | 'version'>[]; update: { item: ShoppingItem; patch: Partial<ShoppingItem> }[]; remove: ShoppingItem[] }`
   - Los artículos `source: 'manual'` **nunca** se tocan.
   - Para los de `source: 'menu'`, la clave es `` `${nombre normalizado}|${unidad base}` `` (usa `normalizeUnit`; si devuelve `null`, la unidad en minúsculas).
   - Necesidad sin artículo → `create` con `{ name, qty, unit, purchased: false, source: 'menu', review }`. Si `review` es `null`, omite el campo. `unit` es la unidad base, o la original si no es medible.
   - Artículo con necesidad y `qty` o `review` distintos:
     - si **no** está comprado → `update` con `{ qty, review }` (`review: undefined` si es `null`);
     - si ya está comprado, no se toca.
   - Artículo `menu` sin necesidad:
     - si no está comprado → `remove`;
     - si está comprado, se queda.

## Pruebas `shopping.test.ts` (vitest)
- `normalizeUnit` en todos los casos.
- Una receta de 4 raciones con `arroz bomba 400 g`, `sal 1 pizca` y `caldo 1 litro`, usada en una comida de 1 ración y en otra de 4 → arroz 500 g, caldo 1250 ml y sal con `'Cantidad orientativa'`.
- **AC-03:** pasar una comida de 1 a 4 raciones recalcula la necesidad (`update` con la nueva cantidad), conserva el «Detergente» manual y deja con `review` un ingrediente no medible.
- Mismo nombre con `g` y `unidad` → dos líneas, las dos con `'Unidades distintas: revisa la cantidad'`.
- Ya comprado: no se actualiza ni se borra.
- Una comida eliminada → el artículo `menu` no comprado va a `remove`.
- Una comida sin receta se ignora.

Ejecuta en `prototype/`: `npx tsc -b` y `npx vitest run src/core/shopping.test.ts` hasta que pasen.
