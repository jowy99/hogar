# TASK-018 (R1) · Versiones de receta: lógica pura

Crea SOLO dos archivos: `prototype/src/core/recipeRevisions.ts` y `prototype/src/core/recipeRevisions.test.ts`. No cambies ningún otro archivo. No leas otros archivos: todo lo que necesitas está aquí.

## Tipos que ya existen (en `prototype/src/core/model.ts`, no los copies, impórtalos)
```ts
export interface RecipeIngredient { name: string; qty: number; unit: string }
export interface Recipe {
  id: string; name: string; servings: number; minutes: number;
  ingredients: RecipeIngredient[]; steps: string[]; photoIds: string[]; version: number;
  revisions?: RecipeRevision[];   // la más antigua primero
}
export interface RecipeRevision {
  version: number; until: string;  // until = fecha AAAA-MM-DD del cambio que la sustituyó
  name: string; servings: number; minutes: number; ingredients: RecipeIngredient[]; steps: string[];
}
```
Import: `import type { Recipe, RecipeRevision } from './model'`.

## Regla
Una revisión vale para las comidas con fecha **anterior** (`<`) a su `until`. Las comidas de `until` en adelante usan la siguiente revisión o, si no hay, la receta actual. Las fechas `AAAA-MM-DD` se comparan como texto.

## `recipeRevisions.ts`
```ts
export const MAX_REVISIONS = 20

/** Devuelve `next` con las revisiones correctas tras editar `prev` el día `today`. */
export function withRevision(prev: Recipe, next: Recipe, today: string): Recipe

/** La receta tal como era para una comida del día `date`. */
export function recipeAt(recipe: Recipe, date: string): Recipe

/** true si para ese día se usa una versión anterior a la actual. */
export function isOldVersion(recipe: Recipe, date: string): boolean
```

`withRevision`:
1. `const old = prev.revisions ?? []`.
2. Si nombre, raciones, minutos, ingredientes y pasos de `prev` y `next` son iguales (compara ingredientes y pasos con `JSON.stringify`), devuelve `{ ...next, revisions: old }` (sin la propiedad si `old` está vacío).
3. Si la última revisión de `old` tiene `until === today`, devuelve `{ ...next, revisions: old }`: la versión intermedia del mismo día no la usó ninguna comida pasada.
4. Si no, añade al final `{ version: prev.version, until: today, name, servings, minutes, ingredients, steps }` copiados de `prev`, y si hay más de `MAX_REVISIONS` quita las más antiguas (del principio).
5. Nunca modifica `prev` ni `next` (devuelve objetos nuevos).

`recipeAt`: busca la primera revisión (en orden) con `date < until`. Si existe, devuelve `{ ...recipe, name, servings, minutes, ingredients, steps, version }` de esa revisión (conserva `id`, `photoIds` y `revisions`). Si no, devuelve `recipe` tal cual.

`isOldVersion`: `recipeAt(recipe, date) !== recipe`.

## Pruebas (Vitest: `import { describe, it, expect } from 'vitest'`)
Usa un ayudante `const base: Recipe = { id: 'r1', name: 'Lentejas', servings: 4, minutes: 40, ingredients: [{ name: 'lentejas', qty: 300, unit: 'g' }], steps: ['Cocer'], photoIds: [], version: 3 }`.
1. Sin cambios de contenido (solo `version` distinta): no añade revisión y no aparece la propiedad `revisions`.
2. Cambiar `servings` a 6 el `'2026-11-11'`: una revisión `{ version: 3, until: '2026-11-11', servings: 4, ... }`.
3. Dos ediciones el mismo día: sigue habiendo una sola revisión y conserva el contenido de antes de la primera edición (servings 4).
4. Edición otro día después: dos revisiones, en orden de fecha.
5. Con 20 revisiones ya guardadas, una edición deja 20 y la primera que queda es la que antes era la segunda.
6. `withRevision` no modifica `prev` (compara con una copia hecha con `structuredClone`).
7. `recipeAt` con revisiones `until '2026-11-05'` (servings 2) y `until '2026-11-11'` (servings 4) y receta actual servings 6: `'2026-11-01'` → 2; `'2026-11-05'` → 4; `'2026-11-10'` → 4; `'2026-11-11'` → 6; `'2026-12-01'` → 6. Comprueba también que conserva `id`.
8. `isOldVersion`: true para `'2026-11-10'`, false para `'2026-11-11'` y false para una receta sin revisiones.

## Comprobar
`npm --prefix prototype exec -- vitest run src/core/recipeRevisions.test.ts` y después `npm --prefix prototype run lint`.

Si una prueba falla, corrige el código, nunca la aserción. Al terminar, resume en 5 líneas qué has escrito y copia la línea «Tests» de la ejecución.
