# TASK-024 (D1) · Arrastrar comidas en el Menú

Archivos: `prototype/src/screens/WeekGrid.tsx`, `prototype/src/screens/MenuScreen.tsx`, `prototype/src/core/mealMove.ts` (nuevo) y su prueba.

1. `core/mealMove.ts`: `export function moveMeal(meals: Meal[], id: string, date: string, slot: 'comida' | 'cena'): { meal: Meal; patch: { date: string; slot: 'comida' | 'cena' } }[]` (tipo `Meal` de `./model`). Si la comida no existe o ya está en ese hueco → `[]`. Si el hueco está libre → un cambio. Si está ocupado → dos cambios: se intercambian. Prueba `core/mealMove.test.ts` con los cuatro casos.
2. `WeekGrid.tsx`: nueva prop `onMove: (mealId: string, date: string, slot: 'comida' | 'cena') => void`. `const zone = useDragZone<HTMLDivElement>(({ id, target }) => { const [date, slot] = target.split('|'); onMove(id, date, slot as 'comida' | 'cena') })` (de `../ui`); `ref={zone}` en `.wgrid`. En el botón de una comida: `data-drag={`meal:${meal.id}`} data-drop={`${d}|${slot}`} data-accept="meal"`. En el botón vacío: `data-drop` y `data-accept` iguales, sin `data-drag`.
3. `MenuScreen.tsx`: `onMove={(id, date, slot) => { for (const c of moveMeal(s.meals, id, date, slot)) void updateMeal(c.meal, c.patch) }}` (`updateMeal` de `../state/store`).
No toques la hoja de la comida: ya permite cambiar día y momento sin arrastrar.

Comprueba con `npm --prefix prototype run check`. Si una prueba del encargo falla, corrige el código, nunca la aserción. Resume en 3 líneas.
