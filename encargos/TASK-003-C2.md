# TASK-003 (C2) · Esquemas de CON-01, CON-03, CON-04 y CON-05

Actúas como **agente de backend**. Continúa en `contracts/` siguiendo exactamente las convenciones que ya existen (lee `contracts/README.md`, un esquema existente como `contracts/schemas/operation.json` y `contracts/test/schemas.test.js`; no cambies el test salvo para que cargue los esquemas nuevos si hiciera falta). Lee `CONTRACTS.md` secciones CON-01, CON-03, CON-04 y CON-05. Escribe SOLO dentro de `contracts/`.

## Esquemas nuevos (`contracts/schemas/`)
- `membership.json` (CON-01): `householdId`, `accountId`, `roleId` (UUID), `permissions`: objeto con secciones `agenda`, `tareas`, `menu`, `recetas`, `compra`, cada una enum `none|read|write|approve`; `accountPolicy`: `{ minor: boolean, restrictedActions: string[] }`.
- `audience.json` (CON-01): `household: boolean`, `roles: uuid[]`, `accounts: uuid[]`, `excluded: uuid[]`, `onlyMe: boolean` (si `onlyMe` es true, el resto debe estar vacío/false: usa `if/then`).
- `error.json` (CON-01 y otros): `{ code, message? }` con `code` enum `NOT_FOUND`, `FORBIDDEN`, `NEEDS_REVIEW`, `AI_QUOTA_EXHAUSTED`, `INVALID_OPERATION_REUSE`, `VALIDATION_FAILED`; si es `AI_QUOTA_EXHAUSTED` exige `resetAt` (date-time).
- `planner-request.json` (CON-03): `week` (date), `timeZone`, `availability` (array `{accountId, start, end}` date-time), `tasks` (array `{occurrenceId, durationMin: entero ≥ 5, deadline: date-time, window?: {start,end}, fixedAccountId? , candidates?: uuid[], version: entero ≥ 1}`; exige `fixedAccountId` o `candidates` con `oneOf`). Sin campo de título.
- `planner-response.json` (CON-03): `proposals` (`{occurrenceId, accountId, start, end, reason: string, revision: entero}`) y `unassigned` (`{occurrenceId, reason}`).
- `meal.json` (CON-04): `mealId`, `date` (date), `slot` (string 1–30), `recipeRevisionId` (UUID) o `note` (string) — exactamente uno con `oneOf`; `plannedServings` entero ≥ 1; `attendees` uuid[].
- `menu-proposal.json` (CON-04): `draftChanges` (array de `meal.json`), `declaredIngredients` (string[]), `warnings` (string[]), `reason` (string), `basedOnVersion` (entero).
- `quota.json` (CON-05): `householdId`, `remaining` entero ≥ 0, `resetAt` date-time, `state` enum `available|reserved|exhausted`.

## Fixtures (`contracts/fixtures/valid|invalid/`, misma convención de nombres)
Usa las cuentas ficticias de `reviews/privacy-and-access.md` (Ana, Bruno, Leo, Nora, Carla) con UUID fijos que declararás en `contracts/fixtures/cuentas.md`. Mínimo 8 válidos (Nora menor con `restrictedActions`, audiencia «Solo yo» de Leo, audiencia hogar con Leo excluido, error `NOT_FOUND`, cupo agotado con `resetAt`, propuesta de planificador con una tarea sin asignar, comida con nota en vez de receta, propuesta de menú del jueves) y 8 inválidos (audiencia «Solo yo» con cuentas, permiso `admin` inexistente, error de cupo sin `resetAt`, tarea de planificador sin persona ni candidatos, tarea de 3 minutos, comida con receta y nota a la vez, `plannedServings` 0, cupo negativo).

Ejecuta `npm test` en `contracts/` hasta que pase. Añade los nuevos esquemas a la tabla del README.
