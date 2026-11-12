# TASK-005 (F1b) · Identificadores UUID y migración de IndexedDB

Actúas como **agente de frontend**. Escribe SOLO en `prototype/src/core/` y `prototype/src/state/store.ts`. Plan: `reviews/client-local.md` §1.1 y F1. No toques `src/ui`, `src/screens` ni estilos. Trabaja archivo por archivo; lee con `offset/limit` si un archivo es largo.

## Por qué
El contrato exige UUID en `scopeId`, `entityId` y referencias. El prototipo usa textos (`'hogar-ana'`, `'task-lunes-1'`, `'member-ana'`, `'recipe-paella'`). Quien ya tenga la PWA instalada no debe perder sus cambios ni su cola.

## Cambios
1. `prototype/src/core/ids.ts` (nuevo):
   - `export const HOGAR_ANA_ID = '1a1a1a1a-0000-0000-0000-000000000001'` (mismo que el servidor).
   - `export const MEMBER_IDS = { 'member-ana': 'a1a1a1a1-0000-0000-0000-000000000001', 'member-leo': 'e1e1e1e1-0000-0000-0000-000000000003', 'member-nora': 'e1e1e1e1-0000-0000-0000-000000000004' }` (cuentas ficticias del servidor, ver `contracts/fixtures/cuentas.md`).
   - `export function isUuid(s: string): boolean`.
   - `export function legacyToUuid(id: string): string`: **síncrona y determinista**. Si `id` ya es UUID, lo devuelve igual; si es `'hogar-ana'` → `HOGAR_ANA_ID`; si está en `MEMBER_IDS`, ese valor; si no, un UUID con forma válida (versión 8: el carácter 13 es `8` y el 17 uno de `89ab`) derivado de un hash FNV-1a de 128 bits (cuatro FNV-1a de 32 bits con semillas distintas) del texto. Sin `crypto.subtle` (debe funcionar dentro del `upgrade` de IndexedDB).
   - `export function remapIds<T>(value: T, ids: Set<string>): T`: copia profunda que sustituye por `legacyToUuid` cualquier string que esté en `ids`.
   - Pruebas en `ids.test.ts`: determinismo, forma UUID válida, UUID sin cambios, miembros y hogar, `remapIds` en objetos anidados y arrays.
2. `prototype/src/core/fixtures.ts`: todos los ids y referencias pasan por `legacyToUuid` (por ejemplo `id: legacyToUuid('task-lunes-1')`), así coinciden con los migrados.
3. `prototype/src/state/store.ts`: `const SCOPE = HOGAR_ANA_ID`.
4. `prototype/src/core/storage/db.ts`: `DB_VERSION = 2`. En `upgrade(db, oldVersion, _newVersion, tx)`, si `oldVersion === 1`, migra **dentro de la transacción de actualización** (sin `await` de otras promesas que no sean de `tx`):
   - Reúne el conjunto de ids antiguos: `data.id` de `entities`, `id` de `blobs`, `'hogar-ana'` y las claves de `MEMBER_IDS`.
   - `entities`: borra y vuelve a escribir cada registro con `remapIds`.
   - `blobs`: igual, con `id` remapeado.
   - `queue`: `scopeId`, `entityId`, `payload` y `dependsOn` con `remapIds`; `operationId` no cambia.
   - `meta`: los registros `conflict:*` con `operation` y `current` remapeados.
   - Los registros que ya son UUID no cambian.
5. Prueba `storage/migration.test.ts` con `fake-indexeddb`:
   - crea a mano una base `organizador` versión 1 con una tarea `task-lunes-1` asignada a `member-ana`, un adjunto de `recipe-paella`, una operación en cola con `scopeId 'hogar-ana'` y un conflicto;
   - abre con `openDb()`;
   - comprueba que todo tiene UUID, que las referencias coinciden entre sí y que la cola conserva el mismo número de operaciones y sus `operationId`.
   - Mira cómo se resetea `fake-indexeddb` en las pruebas existentes (`grep -rn "fake-indexeddb" src`) y haz lo mismo.

Ejecuta en `prototype/`: `npx tsc -b` y `npm test` hasta que pasen todas (85 o más). No ejecutes `npm run e2e`.
