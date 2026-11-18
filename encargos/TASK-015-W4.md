# TASK-015 (W4) · Ajustes del cambio de semana

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/screens/MenuScreen.tsx`, `HoyScreen.tsx`, `MealSheet.tsx`, `NewTaskSheet.tsx`, `EventSheet.tsx` y `SwapSheet.tsx` (en `prototype/src/screens/`). Lee de cada uno solo las líneas con `WEEK`, `week.label`, `eyebrow` o `checkWeek` (usa Grep) y su bloque.

## Lo que ya existe
```ts
// '../state/week': useWeek() → { monday, dates, label, isCurrent }
```

1. **`MenuScreen.tsx`: avisos de la semana que se mira.** Hoy `checkWeek` recibe todas las comidas (`s.meals…`), así que una semana vacía muestra «8 avisos». Pásale solo las de la semana: añade `.filter((m) => week.dates.includes(m.date))` a las comidas que recibe `checkWeek`.
2. **Rango repetido.** En `MenuScreen.tsx` el `eyebrow` de la cabecera repite el rango que ya muestra `WeekNav`: quita la prop `eyebrow` de ese `LargeTitleHeader`. En `HoyScreen.tsx`, en la vista Semana (la que pinta `WeekNav`), el `eyebrow` tampoco debe repetir el rango: deja el `eyebrow` solo para la vista «Hoy» (`view === 'hoy' ? longDate(TODAY) : undefined`).
3. **Hojas con la semana que se mira.** En `MealSheet.tsx`, `NewTaskSheet.tsx` y `EventSheet.tsx`, la lista de días usa la semana actual (`WEEK`) aunque estés viendo otra. Cambia a `const week = useWeek()` y usa como opciones `week.dates`; si la fecha del elemento que se edita (o la del hueco elegido) no está en esos días, añádela al principio para no perderla: `const days = date && !week.dates.includes(date) ? [date, ...week.dates] : week.dates`. En `MealSheet.tsx`, la fecha inicial por defecto pasa de `WEEK[0]` a `week.dates[0]`.
4. **`SwapSheet.tsx`:** los turnos para ceder salen de `routineTurns(s, WEEK[0], WEEK[6])`; usa `week.dates[0]` y `week.dates[6]`.
5. Quita `WEEK` de los imports que dejen de usarlo.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run build 2>&1 | tail -20`, `npm --prefix prototype run lint 2>&1 | tail -10` y `npm --prefix prototype run e2e -- --project=chromium --reporter=line 2>&1 | tail -20`. **No relajes pruebas.**
