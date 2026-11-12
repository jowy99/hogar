# TASK-004 (S2) · POST /sync/push (CON-02)

Actúas como **agente de backend**. Escribe SOLO en `server/`. Lee `CONTRACTS.md` (sección CON-02), `server/src/app.ts`, `server/src/db.ts`, `server/migrations/001_base.sql`, `server/test/app.test.ts` y los esquemas `contracts/schemas/push-request.json`, `operation.json`, `op-result.json`.

## Reglas
- `scopeId` es el `householdId`. Si la cuenta no es miembro de ese hogar → resultado `rejected` con `NOT_FOUND` (no revelar que existe). Los permisos por rol y audiencia llegan en S3: aquí basta la membresía.
- Validar el cuerpo con Ajv 2020 cargando los esquemas de `../contracts/schemas` (añade todos con `ajv.addSchema` y usa `push-request.json`). Cuerpo inválido → HTTP 400 `{ code: 'VALIDATION_FAILED', details }`.
- Procesar las operaciones **en orden**, cada una en **su propia transacción** que incluye efecto + recibo + fila en `changes`.
- Idempotencia: `payload_hash` = sha256 del JSON de la operación con claves ordenadas. Mismo `operationId` y mismo hash → devolver el `result` guardado. Mismo id y hash distinto → `rejected` `INVALID_OPERATION_REUSE` (no se guarda nuevo recibo).
- `dependsOn`: si alguna dependencia no tiene recibo `applied` → `waiting_dependency` y **no** se guarda recibo (para que un reintento posterior pueda aplicarse).
- `create`: si la entidad ya existe → `rejected` `VALIDATION_FAILED`; si no, inserta con `version` 1 → `applied {version: 1}`.
- `update`/`delete`/`markPurchased`: entidad inexistente o borrada → `rejected` `ENTITY_NOT_FOUND` (un artículo borrado no se recrea). `baseVersion` distinto de la versión actual → `conflict` con `current` = `{ version, data }`. Si coincide: `update` sustituye `data` por `payload` y sube versión; `delete` marca `deleted` y sube versión (fila `changes` con `kind 'removed'`); `markPurchased` pone `data.purchased = true` y sube versión.
- Excepción idempotente: `markPurchased` sobre un artículo ya comprado → `applied` con la versión actual aunque `baseVersion` sea antigua, sin subir versión.
- Respuesta HTTP 200 `{ results: { [operationId]: OpResult } }` con la forma de `op-result.json` (campo `status`).

## Código
- `server/src/sync/push.ts` con la lógica (función pura sobre `db` y `accountId`), `server/src/schemas.ts` (Ajv con los esquemas del contrato) y la ruta en `app.ts`.
- `server/test/push.test.ts` (node:test, `app.inject`, base nueva por test con `openDb()` + `seed`), usando el hogar y las cuentas sembradas. Casos: crear tarea → applied v1; reenviar idéntica → mismo resultado; mismo id con payload distinto → INVALID_OPERATION_REUSE; update con baseVersion antigua → conflict con current; update correcto → v2; dependencia ausente → waiting_dependency y, tras aplicar la dependencia, reintento → applied; markPurchased dos veces (la segunda con baseVersion antigua) → applied sin subir versión; markPurchased sobre artículo borrado → ENTITY_NOT_FOUND; Carla al Hogar Ana → NOT_FOUND; cuerpo inválido → 400. Valida cada respuesta 200 contra `push-response.json` con Ajv.

Ejecuta `npm test` y `npm run typecheck` en `server/` hasta que pasen.
