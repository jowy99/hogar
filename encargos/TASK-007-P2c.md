# TASK-007 (P2c) · El turno se propone en su día

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/core/plannerInput.ts` y `prototype/src/core/plannerInput.test.ts`. No leas otros archivos.

**Si una prueba falla, corrige el código: nunca cambies la aserción para que pase**, salvo la indicada en el punto 2.

Problema: el planificador coloca cada tarea en el primer hueco libre antes del plazo. Como el plazo es el final del día del turno, un turno del jueves puede acabar propuesto para el lunes.

1. En `buildPlannerRequest`, si la rutina **no** tiene `window`, usa como ventana el día del turno entero: `window = { start: toIso(occurrence.date, dayStart), end: toIso(occurrence.date, dayEnd) }`. Si la rutina tiene ventana, se queda como está.
2. La prueba que comprobaba que «una rutina sin ventana no lleva la clave `window`» pasa a comprobar que su `window` es el día entero del turno (este cambio sí está pedido).
3. Añade la prueba encadenada con `plan` (importa `plan` de `./planner`): Ana libre toda la semana, turno fijo de Ana el jueves 19 sin ventana de rutina → la propuesta empieza el jueves 19 a las 08:00 (`toIso('2026-11-19', '08:00')`), no el lunes.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): tipos con `npm --prefix prototype run build 2>&1 | tail -20`; pruebas con `npm --prefix prototype test -- src/core/plannerInput.test.ts 2>&1 | tail -30`. Repite hasta que pasen.
