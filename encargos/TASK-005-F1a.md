# TASK-005 (F1a) · Resultados de operación con la forma del contrato

Actúas como **agente de frontend**. Escribe SOLO en `prototype/src/core/` y `prototype/src/state/store.ts`. Plan: `reviews/client-local.md` §1.2-1.4. No toques la interfaz (`src/ui`, `src/screens`) ni los estilos. Trabaja archivo por archivo; lee con `offset/limit` si un archivo es largo.

## Cambios
1. `prototype/src/core/model.ts`:
   - En `OpApplied`, `OpConflict`, `OpRejected` y `OpWaitingDependency` el discriminador pasa de `kind` a `status` (mismos valores).
   - `RejectionCode` = `'INVALID_OPERATION_REUSE' | 'VERSION_MISMATCH' | 'ENTITY_NOT_FOUND' | 'NOT_FOUND' | 'FORBIDDEN' | 'VALIDATION_FAILED'` (se quita `MISSING_DEPENDENCY`; si algún código lo usa, sustitúyelo por el estado `waiting_dependency`).
   - `OpConflict.current` pasa a ser `{ version: number; data: Record<string, unknown> }` (forma del servidor).
2. Sustituye `.kind` / `kind:` de esos resultados en `operations.ts`, `sync/engine.ts`, `sync/fakeAdapter.ts` y sus pruebas (`*.test.ts`). Cuidado: no cambies otros `kind` que no sean de `OpResult`.
3. `fakeAdapter.ts`: el conflicto devuelve `current: { version, data }` usando la versión guardada en `data.version`.
4. `engine.ts`:
   - `saveConflict` guarda `current` con la nueva forma.
   - `loadConflicts` normaliza conflictos antiguos ya guardados en IndexedDB: si `current` tiene `type` y `data`, conviértelo a `{ version: current.data.version, data: current.data }`. Añade una prueba de esa normalización.
5. `store.ts`, `resolveConflict`:
   - «theirs» guarda `{ type: c.operation.entityType, data: { ...current.data, version: current.version } }`.
   - «mine» usa `current.version` como base.

Ejecuta en `prototype/`: `npx tsc -b` y `npm test` hasta que pasen (84 pruebas o más). No ejecutes `npm run e2e`.
