# TASK-003 (C1) · Esquemas de CON-02 y entidades

Actúas como **agente de backend**. Trabajo preparatorio con datos ficticios (el stack aún no está decidido). Escribe SOLO dentro de `contracts/`. Lee `CONTRACTS.md` (sección CON-02) y `prototype/src/core/model.ts` (tipos que ya usa el prototipo; alinéate con ellos y anota diferencias con el contrato).

## Qué crear
1. `contracts/package.json`: `{"name":"contratos","private":true,"type":"module","scripts":{"test":"node --test"},"devDependencies":{"ajv":"^8","ajv-formats":"^3"}}`. Ejecuta `npm install` dentro de `contracts/`.
2. `contracts/README.md`: qué hay, revisión `0.1-propuesta` (la de `CONTRACTS.md`), cómo ejecutar `npm test`, y una tabla «Diferencias con el prototipo» (p. ej. el prototipo usa `{type,data}` y `version`; el contrato pide `baseVersion` en la operación; `Meal` del contrato usa `recipeRevisionId` y `plannedServings`, el prototipo `recipeId` y `servings`).
3. Esquemas JSON Schema 2020-12 en `contracts/schemas/` (un archivo por esquema, `$id` tipo `https://organizador.local/schemas/<nombre>.json`):
   - `operation.json`: `operationId`, `scopeId`, `entityId` (UUID), `entityType` (enum: task, calendarEvent, recipe, meal, shoppingItem, attachment), `action` (enum: create, update, delete, markPurchased), `baseVersion` (entero ≥ 1 o null; null solo con `create`, usa `if/then`), `dependsOn` (array de UUID, único), `payload` (objeto), `createdAt` (date-time). `additionalProperties: false`.
   - `push-request.json`: `deviceId` (string 1–100) y `operations` (array 1–200 de `operation.json` por `$ref`).
   - `op-result.json`: `oneOf` de `applied {status, version}`, `conflict {status, current}`, `rejected {status, code}` con `code` enum (`INVALID_OPERATION_REUSE`, `VERSION_MISMATCH`, `ENTITY_NOT_FOUND`, `NOT_FOUND`, `FORBIDDEN`, `VALIDATION_FAILED`), `waiting_dependency {status}`. Campo discriminante `status`.
   - `push-response.json`: `results`: objeto cuyas claves son UUID y valores `op-result.json`.
   - `pull-response.json`: `changes` (array de `{entityType, entityId, version, data}`), `removed` (array de `{entityType, entityId, reason: enum revoked|deleted}`), `cursor` (string), `cursorExpired` (boolean).
   - `attachment.json`: `attachmentId` (UUID), `recipeId` (UUID), `status` enum (local, uploading, available), `mime` enum (image/jpeg, image/png, image/heic), `size` entero 1–5242880.
4. Fixtures en `contracts/fixtures/valid/` y `contracts/fixtures/invalid/` (un JSON por caso, nombre descriptivo). Usa UUID ficticios fijos y el Hogar Ana. Mínimo: 6 válidos (create, update, delete, markPurchased con dependencia, push-response con los cuatro estados, pull-response con una retirada por revocación) y 8 inválidos (create con baseVersion, update con baseVersion null, action desconocida, operationId no UUID, campo extra, push vacío, foto de 6 MB, rejected sin code).
5. `contracts/test/schemas.test.js` con `node:test` y Ajv (`new Ajv2020({allErrors:true})` de `ajv/dist/2020.js` + `ajv-formats`): carga todos los esquemas, valida cada fixture de `valid/` con el esquema indicado en un campo de nombre (convención: prefijo del archivo = nombre del esquema, p. ej. `operation.create-task.json`) y espera `true`; los de `invalid/` esperan `false`.

Ejecuta `npm test` en `contracts/` hasta que pase. No toques nada fuera de `contracts/`.
