# TASK-018 (R2) · Impacto en la compra al editar una receta

Crea SOLO `prototype/src/core/shoppingImpact.ts` y `prototype/src/core/shoppingImpact.test.ts`. No cambies ningún otro archivo. No leas otros archivos: todo lo que necesitas está aquí.

## Lo que ya existe (impórtalo, no lo copies)
```ts
import type { Meal, Recipe } from './model'
import { planShopping, type PlannedNeed } from './shopping'
// interface PlannedNeed { key: string; name: string; qty: number; unit: string; review: string | null }
// planShopping(meals: Meal[], recipes: Recipe[]): PlannedNeed[]
//   Suma los ingredientes de las recetas de cada comida escalados a meal.servings / recipe.servings.
//   Agrupa por `key` (nombre en minúsculas + '|' + unidad base: 'g', 'ml', 'unidad'...) y redondea.
// Meal: { id, date: 'AAAA-MM-DD', slot: 'comida'|'cena', recipeId?: string, title, servings, version, kind?: 'cocinar'|'sobras'|'fuera' }
// Recipe: { id, name, servings, minutes, ingredients: { name, qty, unit }[], steps: string[], photoIds: string[], version }
```

## `shoppingImpact.ts`
```ts
export interface ImpactLine {
  key: string
  name: string
  unit: string
  before: number   // 0 si antes no estaba
  after: number    // 0 si ya no hace falta
}

/** Cómo cambia la compra de las comidas desde `today` (incluido) si `before` pasa a ser `after`. */
export function shoppingImpact(meals: Meal[], before: Recipe, after: Recipe, today: string): ImpactLine[]
```
1. `const affected = meals.filter((m) => m.date >= today && (m.recipeId === before.id || m.dessertRecipeId === before.id))`. Si está vacío, devuelve `[]`.
2. `const a = planShopping(affected, [before])`, `const b = planShopping(affected, [after])`.
3. Une por `key`. Para cada clave, `before` = qty en `a` (o 0), `after` = qty en `b` (o 0). Nombre y unidad: de `b` si existe, si no de `a`.
4. Devuelve solo las líneas con `before !== after`, ordenadas por `name` con `localeCompare(…, 'es')`.

(`Meal` tiene además `dessertRecipeId?: string`; úsalo como en el paso 1.)

## Pruebas (Vitest)
Ayudantes:
```ts
const lentejas: Recipe = { id: 'r1', name: 'Lentejas', servings: 4, minutes: 40, ingredients: [{ name: 'Lentejas', qty: 300, unit: 'g' }, { name: 'Zanahoria', qty: 2, unit: 'unidad' }], steps: ['Cocer'], photoIds: [], version: 1 }
const meal = (id: string, date: string, recipeId = 'r1'): Meal => ({ id, date, slot: 'comida', recipeId, title: 'Lentejas', servings: 4, version: 1 })
```
1. Sin comidas futuras de esa receta (una del `'2026-11-10'` con today `'2026-11-11'`) → `[]`.
2. Subir lentejas a 400 g con una comida el `'2026-11-12'` → una línea `{ name: 'Lentejas', unit: 'g', before: 300, after: 400 }`.
3. Quitar la zanahoria → línea con `before: 2, after: 0`.
4. Añadir `{ name: 'Cebolla', qty: 1, unit: 'unidad' }` → línea con `before: 0, after: 1`.
5. Dos comidas futuras (`'2026-11-11'` y `'2026-11-13'`) y subir a 400 g → `before: 600, after: 800`.
6. Una comida de otra receta (`recipeId: 'r2'`) no cuenta → `[]` al cambiar r1 si solo hay esa comida.
7. Sin cambios en ingredientes (solo cambian los pasos) → `[]`.
8. Las líneas salen ordenadas por nombre (Cebolla antes que Lentejas).

## Comprobar
`npm --prefix prototype exec -- vitest run src/core/shoppingImpact.test.ts` y `npm --prefix prototype run lint`.

Si una prueba falla, corrige el código, nunca la aserción. Al terminar, resume en 5 líneas y copia la línea «Tests».
