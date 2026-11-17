# TASK-013 (T1) · Plantillas de semana: lógica (REQ-23, AC-23)

Actúas como **agente de frontend**. Crea SOLO `prototype/src/core/weekTemplate.ts` y `prototype/src/core/weekTemplate.test.ts`. Lógica pura, sin React. No leas otros archivos.

**Si una prueba falla, corrige el código: nunca cambies la aserción.**

## Lo que ya existe (impórtalo de `./model`)
```ts
Meal = { id; date: 'YYYY-MM-DD'; slot: 'comida' | 'cena'; recipeId?; title; servings; version; kind?: 'cocinar' | 'sobras' | 'fuera'; dessertRecipeId?; attendees?: string[] }
```

## API
```ts
export interface TemplateMeal { weekday: number; slot: 'comida' | 'cena'; title: string; servings: number; recipeId?: string; kind?: 'cocinar' | 'sobras' | 'fuera'; dessertRecipeId?: string; attendees?: string[] }
// weekday: 0 = lunes … 6 = domingo
export interface WeekTemplate { name: string; meals: TemplateMeal[] }
export type NewMeal = Omit<Meal, 'id' | 'version'>

export function templateFromWeek(name: string, weekDates: string[], meals: Meal[]): WeekTemplate
export function applyTemplate(t: WeekTemplate, weekDates: string[], existing: Meal[], opts?: { replace?: boolean }): { create: NewMeal[]; replace: { meal: Meal; with: NewMeal }[]; skipped: { date: string; slot: 'comida' | 'cena'; existingTitle: string }[] }
```
- `templateFromWeek`: toma las comidas cuya `date` está en `weekDates` (en esa posición = `weekday`), copia sus campos (sin `id`, `version` ni `date`) y las ordena por `weekday` y luego `comida` antes que `cena`. `name` recortado; si queda vacío, `'Mi semana'`.
- `applyTemplate`: para cada comida de la plantilla calcula `date = weekDates[weekday]`.
  - Si no hay comida en esa fecha y franja → va a `create`.
  - Si la hay y `replace` no es `true` → va a `skipped` con el título existente (**no se pisa nada sin confirmación**, AC-23).
  - Si la hay y `replace === true` → va a `replace` con la comida existente y la nueva.
  - No incluyas en `NewMeal` claves con valor `undefined` (copia solo las que existan).
- No mutes ninguna entrada.

## Pruebas
Semana A del 9 al 15 y semana B del 16 al 22.
- `templateFromWeek('  ', semanaA, comidas)` → nombre «Mi semana»; una comida del martes 10 cena sale con `weekday: 1`, `slot: 'cena'`; una comida del 16 (otra semana) no entra.
- Aplicar a la semana B sin comidas → todo en `create` con las fechas correctas (`weekday 1` → `'2026-11-17'`).
- Aplicar con una comida existente el 17 cena y sin `replace` → esa va a `skipped` con su título; las demás a `create`.
- Con `replace: true` → esa va a `replace`.
- Se conservan `kind`, `dessertRecipeId` y `attendees`; una plantilla sin `attendees` no añade la clave.
- Las entradas no cambian (compara con una copia con `structuredClone`).

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20`; `npm --prefix prototype test -- src/core/weekTemplate.test.ts 2>&1 | tail -30`. Repite hasta que pasen.
