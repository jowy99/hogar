# TASK-006 (R3) · Reglas del servidor para rutinas y relevos

Actúas como **agente de backend**. Toca SOLO estos archivos:
- `server/src/access.ts`;
- `server/src/sync/push.ts`;
- crea `server/test/swaps.test.ts`.

Copia el patrón de `mealSuggestion`, que ya está en los dos archivos:
- en `access.ts`, el bloque `if (entity.type === 'mealSuggestion')` (línea 63, más o menos);
- en `push.ts`, la validación al crear (línea 169, más o menos) y al actualizar (línea 273, más o menos).

Lee solo esas zonas con `offset/limit`. Para las pruebas, copia el estilo de `server/test/suggestions.test.ts`.

Node ejecuta TypeScript sin compilar: nada de `enum`, `namespace` ni `import x = require()`.

## Módulo compartido (ya existe, no lo cambies)
`contracts/lib/routines.ts` exporta `occurrences(routineId, routine, from, to, swaps)` → `{ occurrenceId, routineId, date, index, assignee, swappedBy }[]` y `canConfirmSwap(swap, currentAssignee, routineVersion)` → `{ ok: true } | { ok: false, reason }`. Impórtalo desde `push.ts` con `'../../../contracts/lib/routines.ts'`.

Para saber quién tiene un turno, escribe en `push.ts` el helper `async function assigneeOf(tx, householdId, routineId, date, excludeSwapId?)`:
1. lee la rutina con `SELECT version, data FROM entities WHERE id=$1 AND household_id=$2 AND type='routine' AND deleted=FALSE`;
2. lee los relevos del hogar (`type='swap'`, no borrados), quitando el de `excludeSwapId`;
3. llama a `occurrences(routineId, data, date, date, swaps)`.

Devuelve `{ assignee, version }`, o `null` si no hay rutina u ocurrencia ese día.

## Reglas
### `routine`
- `canWrite`: solo `admin` y `adult` en `create`, `update` y `delete`; un menor, nunca.
- `push`, en `create` y `update`:
  - valida con `validator('routine.json')`;
  - cada persona de `assignment.people` debe ser miembro del hogar (`memberships`).

  Si algo falla → `rejected VALIDATION_FAILED`.

### `swap`
- `canWrite`:
  - `create`: solo si `entity.data.from === viewer.accountId`;
  - `update`: si el viewer es `from` o `to` del relevo **actual**;
  - `delete`: nunca (se cancela con `status: 'cancelled'`).
- `push` `create`, con `validator('swap.json')`:
  - debe ser `status 'proposed'`, `acceptedByFrom true` y `acceptedByTo false`;
  - `assigneeOf(occurrence)` debe ser `from` y su `version` igual a `basedOnVersion`;
  - si hay `compensation`, `assigneeOf(compensation)` debe ser `to`;
  - si algo falla → `VALIDATION_FAILED`.
- `push` `update`, con `validator('swap.json')`:
  - `occurrence`, `from`, `to`, `compensation` y `basedOnVersion` no pueden cambiar → `VALIDATION_FAILED`;
  - **aceptaciones autenticadas** (CON-03): si cambia `acceptedByTo`, el viewer debe ser `to`; si cambia `acceptedByFrom`, debe ser `from`. Si no → `FORBIDDEN`;
  - cambios de estado permitidos:
    - `proposed` → `rejected`, solo `to`;
    - `proposed` → `cancelled`, solo `from`;
    - `proposed` → `confirmed`, solo `to`, con las dos aceptaciones y `canConfirmSwap(payload, assigneeOf(occurrence, excluyendo este relevo).assignee, version)` con `ok`;
    - si no se cumple → `VALIDATION_FAILED`;
    - cualquier otro cambio de estado → `VALIDATION_FAILED`.

## Pruebas `server/test/swaps.test.ts`
Ana siembra con `POST /sync/push` una rutina rotatoria Ana/Leo de lunes a viernes, desde el lunes 2026-11-09, «Cocinar la cena», 60 minutos, sin ventana y activa. El lunes 9 es de Ana, el martes 10 de Leo y el miércoles 11 de Ana.
1. Nora (menor) intenta crear una rutina → `FORBIDDEN`. Una rutina con una persona que no es del hogar (Carla `c1c1c1c1-0000-0000-0000-000000000005`) → `VALIDATION_FAILED`.
2. **Relevo sin deuda (AC-10):**
   - Leo propone ceder el 10 a Ana → `applied`;
   - Ana acepta y confirma (`acceptedByTo true`, `status 'confirmed'`) → `applied`;
   - un pull muestra el relevo `confirmed`.
3. Leo intenta confirmar él mismo (poniendo `acceptedByTo true`) → `FORBIDDEN`.
4. Propuesta con `from` igual a Ana para el martes 10, que es de Leo → `VALIDATION_FAILED`.
5. Intercambio:
   - Leo propone el 10 a cambio del 11, que es de Ana → `applied`;
   - Ana confirma → `applied`.
6. Leo cancela una propuesta suya → `applied`. Ana intenta cancelarla → `VALIDATION_FAILED`.
7. Ana intenta borrar un relevo → `FORBIDDEN`.

En `server/`, ejecuta `npm test` y `npm run typecheck` hasta que pasen todas, también las anteriores.
