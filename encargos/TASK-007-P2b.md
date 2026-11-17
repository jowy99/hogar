# TASK-007 (P2b) · Correcciones de la entrada del planificador

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/core/plannerInput.ts` y `prototype/src/core/plannerInput.test.ts`. No leas otros archivos.

**Si una prueba falla, corrige el código: nunca cambies la aserción para que pase**, salvo en los puntos 4 y 5, que se cambian como se indica.

## Código (`plannerInput.ts`)
1. **Fallo grave:** `freeGaps` usa `const ref = '1970-01-01'` para el tramo del día, así que los huecos salen en 1970 y se descartan todos los bloques ocupados. Cambia la firma a `freeGaps(date: string, blocks, dayStart, dayEnd)`, usa `toIso(date, dayStart)` y `toIso(date, dayEnd)`, y pásale `date` desde `buildPlannerRequest`. Borra `ref`.
2. Quita el caso especial `if (blocks.length === 0)`: el bucle general ya lo resuelve. Con `clipped` vacío, `merged` no debe empezar con `clipped[0]` (hoy vale `undefined` y rompe): empieza con `[]` y añade dentro del bucle.
3. En los turnos: `routine.assignment` solo tiene `mode` y `people`. Cambia el bloque de candidatos a `task.candidates = [...routine.assignment.people]` (sin `filter`).

## Pruebas (`plannerInput.test.ts`)
4. Borra la clave inventada `fixedAccountId` de los objetos `assignment` de las rutinas de prueba (líneas ~282, ~326 y ~373): el tipo solo admite `{ mode, people }`.
5. En el evento de prueba de la línea ~358, la audiencia debe ser un `Audience` válido. Usa exactamente `audience: { household: false, roles: [], accounts: [], excluded: [], onlyMe: true }`.
6. Asegúrate de que la prueba «Sin eventos ni tareas» compara **las fechas exactas**: cada hueco debe ser `{ start: toIso(día, '08:00'), end: toIso(día, '22:00') }` para cada día de `weekDates('2026-11-16')`. Hoy pasa aunque el código devuelve 1970.
7. Añade: un evento de Ana el miércoles 18 de 21:00 a 23:30 → su miércoles termina a las 21:00 (el bloque se recorta al tramo del día).

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): tipos con `npm --prefix prototype run build 2>&1 | tail -20`; pruebas con `npm --prefix prototype test -- src/core/plannerInput.test.ts 2>&1 | tail -30`. Repite hasta que pasen.
