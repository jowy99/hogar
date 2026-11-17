# TASK-007 (P1b) · Correcciones del planificador

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/core/planner.ts` y `prototype/src/core/planner.test.ts`. No leas otros archivos.

**Si una prueba falla, corrige el código: nunca cambies la aserción para que pase**, salvo la del punto 5, que está mal y se cambia como se indica.

## Cambios en `planner.ts`
1. **Simplifica `calcFreeGaps`**: hoy repite dos veces el mismo bucle. Extrae `freeSegments(blocks, taken, deadlineMs, clip?: { start: number; end: number }): { startMs: number; endMs: number }[]` que recorte cada bloque a `clip` (si hay), reste las asignaciones y corte en el plazo. `calcFreeGaps` la llama con la ventana; si no hay ventana o no sale ningún segmento de al menos `durationMin`, la vuelve a llamar sin `clip`. Marca `inWindow: true` solo en los segmentos obtenidos con ventana. Filtra por duración mínima y **ordena por `startMs` ascendente** (el más temprano primero). **Borra el orden «por proximidad a la ventana»**: no está en la especificación.
2. **Borra el bloque «Ordenar huecos por proximidad a la ventana (si existe)»** de `plan` (líneas con `personGaps.sort` que usan `wStart`).
3. **Desempate al elegir persona** (el `personGaps.sort` que queda): menos minutos asignados → **hueco más temprano** (`a.gap.startMs - b.gap.startMs`) → orden en `eligible`. Hoy usa `b.gap.endMs - a.gap.endMs`, que es incorrecto.
4. **Plan anterior**:
   - pasa a `calcFreeGaps` solo las asignaciones de **esa persona** (`taken.filter(t => t.accountId === prev.accountId)`), no las de todos;
   - y **sin ventana** (`undefined`): la especificación pide «persona elegible, hueco libre en ese momento, dentro del plazo».
   - Comprueba también `prevStart + durationMin*60000 <= deadlineMs`.

## Cambios en `planner.test.ts`
5. En «no se solapan», la aserción `toBeGreaterThan(anAs[0] + 60 * 60000)` está mal: una tarea de 9:00 a 10:00 y otra a las 10:00 no se solapan. Cámbiala por `toBeGreaterThanOrEqual(anAs[0] + 60 * 60000)`. Además quita el `if (anAs.length >= 2)` y deja solo Ana disponible en esa prueba (sin `baseAvail`) para que ambas tareas sean suyas; añade `expect(anAs).toHaveLength(2)`.
6. Añade estas pruebas:
   - **Plan anterior con otra persona ocupando esa hora**: Leo ya tiene asignada una tarea fija el lunes 16 de 15:00 a 16:00 (otra ocurrencia, procesada antes) y el plan anterior pone una tarea de Ana a las 15:00 del mismo día → se mantiene con el motivo «Se mantiene el plan anterior».
   - **Plan anterior fuera de la ventana pero válido** → se mantiene.
   - **Desempate por hueco más temprano**: Ana y Leo con 0 minutos; Ana libre desde las 12:00 y Leo desde las 10:00 el mismo día; una tarea de 30 min sin persona fija → va a Leo a las 10:00.
   - **Ventana sin hueco**: Ana libre de 09:00 a 21:00, ventana de 06:00 a 07:00 → se coloca a las 09:00 (el primer hueco), y el motivo no menciona la franja.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): tipos con `npm --prefix prototype run build 2>&1 | tail -20`; pruebas con `npm --prefix prototype test -- src/core/planner.test.ts 2>&1 | tail -30`. Repite hasta que pasen.
