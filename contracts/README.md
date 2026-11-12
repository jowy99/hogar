# Contratos — esquemas JSON Schema

## Qué hay

- `schemas/` — esquemas JSON Schema 2020-12 para las operaciones y entidades de CON-02.
- `fixtures/valid/` y `fixtures/invalid/` — datos de prueba para validar los esquemas.
- `test/schemas.test.js` — tests con `node:test` y Ajv.

## Revisión

`0.1-propuesta` (la misma revisión de `CONTRACTS.md`).

## Cómo ejecutar

```bash
npm install
npm test
```

## Tipos TypeScript

Los archivos `types/*.d.ts` se generan automáticamente desde los esquemas JSON en `schemas/`:

```bash
npm run types          # regenera todos los tipos
npm run types:check    # falla (exit 1) si algo difiere del disco
```

`npm test` ejecuta `types:check` antes de los tests, por lo que el paso falla si los tipos no están al día con los esquemas.

## Diferencias con el prototipo

| Concepto | Prototipo (`model.ts`) | Contrato (esquemas) |
|---|---|---|
| Discriminante de resultado | campo `kind` (`OpApplied.kind`) | campo `status` |
| `baseVersion` en `create` | `number \| null` sin restricción | `null` solo con `create`; entero ≥ 1 con `if/then` |
| `Meal.recipeId` | `recipeId?: string` | `recipeRevisionId` referenciado por operación |
| `Meal.servings` | `servings: number` | `plannedServings: number` |
| `Attachment.status` | `'local' \| 'subiendo' \| 'disponible'` | `'local' \| 'uploading' \| 'available'` (inglés) |
| `RejectionCode` | `MISSING_DEPENDENCY` | `VERSION_MISMATCH`, `ENTITY_NOT_FOUND`, `NOT_FOUND`, `FORBIDDEN`, `VALIDATION_FAILED`, `INVALID_OPERATION_REUSE` |
| `push-request` | no existe en el prototipo | nuevo: `{ deviceId, operations[] }` |
| `pull-response` | no existe en el prototipo | nuevo: `{ changes, removed, cursor, cursorExpired }` |
