# TASK-004 (S8) · Sugerencias de menú: contrato y permisos en el servidor (REQ-09)

Actúas como **agente de backend**. Regla de producto (**propuesta**, pendiente de confirmar por el usuario): cualquier miembro, también un menor, puede **sugerir** un plato para una comida. Quien aprueba el menú (roles `admin` y `adult`) acepta, descarta, responde o pide otra opción. Quien sugirió puede retirar su sugerencia mientras esté pendiente.

Node ejecuta TypeScript sin compilar: nada de `enum`, `namespace` ni `import x = require()`. Sin dependencias nuevas.

## Parte 1 · Contrato (`contracts/`)
1. Crea `contracts/schemas/meal-suggestion.json`:
   - JSON Schema 2020-12, con `$id` `https://organizador.local/schemas/meal-suggestion.json`;
   - copia el estilo de `contracts/schemas/member-profile.json` y usa `additionalProperties: false`;
   - campos:
     - `mealId` (uuid);
     - `proposedBy` (uuid);
     - `title` (string de 1 a 80);
     - `recipeId` (uuid o `null`);
     - `basedOnVersion` (entero ≥ 1: la versión de la comida cuando se sugirió);
     - `status` (`"pending" | "accepted" | "dismissed" | "more_requested"`);
     - `reply` (string de 0 a 280 o `null`).
   - Todos los campos son obligatorios.
2. Añade `"mealSuggestion"` al `enum` de `entityType`:
   - en `contracts/schemas/operation.json`;
   - y en los dos `enum` de `contracts/schemas/pull-response.json`.
3. Fixtures:
   - `fixtures/valid/meal-suggestion-nora-macarrones.json`: Nora (`e1e1e1e1-0000-0000-0000-000000000004`) sugiere «Macarrones con tomate», sin receta, pendiente;
   - `fixtures/invalid/meal-suggestion-bad-status.json`: con `status` igual a `"maybe"`.
4. En `contracts/`, ejecuta `npm run types` y después `npm test` hasta que pase.

## Parte 2 · Servidor (`server/`)
1. En `server/src/access.ts`, dentro de `canWrite` y **antes** de la regla general, si `entity.type === 'mealSuggestion'`:
   - `create`: cualquier rol, pero solo si `entity.data.proposedBy === viewer.accountId`;
   - `update`: solo `admin` o `adult`;
   - `delete`: `admin`, `adult`, o quien la propuso (`entity.data.proposedBy === viewer.accountId`) mientras `entity.data.status === 'pending'`;
   - cualquier otro caso → `false`.
2. En `server/src/sync/push.ts`, para `mealSuggestion`, copia exactamente el patrón de `memberProfile`:
   - valida el `payload` con `validator('meal-suggestion.json')` en `create` y en `update`; si no es válido → `rejected VALIDATION_FAILED`;
   - en `update`, `proposedBy` y `mealId` no pueden cambiar → `VALIDATION_FAILED`;
   - en `create`, la comida `mealId` debe existir en el hogar (`type = 'meal'`, no borrada) → si no, `VALIDATION_FAILED`.
3. Pruebas en `server/test/suggestions.test.ts`. Copia el estilo de `server/test/profiles.test.ts` y siembra con `POST /sync/push` como Ana una comida (`entityType: 'meal'`, `payload: { title: 'Lentejas', date: '2026-11-13', slot: 'comida', servings: 4 }`):
   1. Nora sugiere → `applied`.
   2. Nora intenta crear una sugerencia con `proposedBy` igual a Leo → `FORBIDDEN`.
   3. Nora intenta aceptar (`update` con `status: 'accepted'`) → `FORBIDDEN`; Leo (adulto) acepta → `applied`.
   4. Nora retira la suya cuando está pendiente (`delete`) → `applied`; con otra ya aceptada → `FORBIDDEN`.
   5. Sugerencia para una comida que no existe → `VALIDATION_FAILED`; `status` inválido → `VALIDATION_FAILED`.
   6. Leo y Nora reciben la sugerencia en `GET /sync/pull?householdId=…&deviceId=…`.
4. En `server/`, ejecuta `npm test` y `npm run typecheck` hasta que pasen todas, también las anteriores.
