# TASK-005 (C1) · Comidas completas en el modelo y en la compra

Actúas como **agente de frontend**. Modifica SOLO:
- `prototype/src/core/model.ts` (solo la interfaz `Meal`, líneas ~56-64)
- `prototype/src/core/shopping.ts` (solo la función `planShopping`, líneas ~47-110)
- `prototype/src/core/shopping.test.ts` (añade pruebas al final; no cambies las existentes)
- crea `prototype/src/core/mealParts.ts` y `prototype/src/core/mealParts.test.ts`

No leas otros archivos. **Archivos largos:** de `shopping.ts` lee solo las líneas 1-100; de `shopping.test.ts` lee solo las 30 primeras (para ver los imports y cómo se crean recetas y comidas) y las 15 últimas, y añade tus pruebas al final con Edit. No leas nada más de ellos. **Si una prueba falla, corrige el código: nunca cambies la aserción.**

## 1. `Meal` (model.ts): añade tres campos **opcionales** (los datos guardados siguen siendo válidos)
```ts
/** Qué se hace: cocinar (por defecto), sobras o comer fuera. */
kind?: 'cocinar' | 'sobras' | 'fuera';
/** Receta de postre, con las mismas raciones que la comida. */
dessertRecipeId?: string;
/** Quién come (ids de miembro). Si falta, comen todos los miembros del hogar. */
attendees?: string[];
```

## 2. `mealParts.ts`
```ts
import type { Meal } from './model'
export const mealKind = (m: Meal): 'cocinar' | 'sobras' | 'fuera' => m.kind ?? 'cocinar'
export const mealAttendees = (m: Meal, memberIds: string[]): string[] => m.attendees && m.attendees.length > 0 ? m.attendees.filter((id) => memberIds.includes(id)) : memberIds
/** Recetas que se cocinan en esta comida: principal y postre. Sobras y comer fuera no cocinan nada. */
export const cookedRecipeIds = (m: Meal): string[] => mealKind(m) !== 'cocinar' ? [] : [m.recipeId, m.dessertRecipeId].filter((x): x is string => !!x)
export const KIND_LABEL = { cocinar: 'Cocinar', sobras: 'Sobras', fuera: 'Comer fuera' } as const
```
Pruebas: comida sin `kind` → `'cocinar'`; `attendees` vacío o ausente → todos; `attendees` con un id que ya no es miembro → se descarta; `cookedRecipeIds` con principal y postre → los dos; con `kind: 'sobras'` → `[]`.

## 3. `planShopping` (shopping.ts)
Hoy recorre cada comida y usa solo `meal.recipeId`. Cámbialo para que recorra `cookedRecipeIds(meal)` (impórtalo de `./mealParts`) y sume los ingredientes de **cada** receta con la misma escala `meal.servings / recipe.servings`. El resto de la función (unidades, revisión, acumulador) no cambia: extrae el cuerpo que procesa una receta a una función interna `addRecipe(recipe, scale)` y llámala por cada id.

Pruebas nuevas al final de `shopping.test.ts`:
- Comida con `kind: 'sobras'` y receta → no aporta ingredientes.
- Comida con `kind: 'fuera'` → no aporta ingredientes.
- Comida para 4 con principal (2 raciones, 100 g de arroz) y postre (4 raciones, 1 l de leche) → 200 g de arroz y 1 l de leche.
- Las pruebas existentes siguen pasando sin cambios.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20`; `npm --prefix prototype test -- src/core/mealParts.test.ts src/core/shopping.test.ts 2>&1 | tail -30`. Repite hasta que pasen.
