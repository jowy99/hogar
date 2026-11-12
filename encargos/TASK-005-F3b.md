# TASK-005 (F3b) · Aplicar el pull en la copia local

Actúas como **agente de frontend**. Crea SOLO tres archivos nuevos: `prototype/src/core/storage/pullStore.ts`, `prototype/src/core/sync/pull.ts` y `prototype/src/core/sync/pull.test.ts`. No edites ningún otro archivo ni leas archivos largos: lo que necesitas está aquí.

## Contexto
- `prototype/src/core/storage/db.ts` exporta `openDb()` (idb). Stores: `entities` (keyPath `data.id`, índice `type`), `queue` (keyPath `operationId`; cada operación tiene `entityId`), `blobs` (keyPath `id`), `meta` (keyPath `key`; registros `{ key, ...lo que quieras }`).
- Entidad local: `{ type, data }` donde `data` incluye `id` y `version`. Tipos locales: `member` (solo local), `task`, `calendarEvent`, `recipe`, `meal`, `shoppingItem`, `attachment` (solo local de momento) y `memberProfile`.
- Patrón de transacción de `storage/repo.ts`: `const tx = db.transaction([...], 'readwrite'); tx.done.catch(() => undefined); ...; await tx.done;`. **Dentro de una transacción solo se esperan peticiones de esa transacción** (Safari la cierra si esperas otra cosa).
- `prototype/src/core/sync/types.ts` exporta:
  ```ts
  export interface PullResponse {
    changes: { entityType: ServerEntityType; entityId: string; version: number; data: object }[];
    removed: { entityType: ServerEntityType; entityId: string; reason: 'revoked' | 'deleted' }[];
    cursor: string; cursorExpired: boolean;
  }
  ```
- `prototype/src/core/sync/adapter.ts`: `SyncAdapter` tiene `pull?(householdId, deviceId, cursor: string | null): Promise<PullResponse>`.
- `prototype/src/core/sync/httpAdapter.ts` exporta `SyncHttpError` (`status`, `code`). Un 404 significa acceso retirado (caso P-08).

## `storage/pullStore.ts`
- `const SERVER_TYPES = ['task','calendarEvent','recipe','meal','shoppingItem','memberProfile']`. Los tipos `member` y `attachment` nunca se tocan aquí.
- `getCursor(householdId): Promise<string | null>` y la escritura del cursor (clave `pull-cursor:<householdId>`).
- `getLastVerifiedAt(): Promise<string | null>` (clave `last-verified-at`).
- `applyPull(householdId, res: PullResponse, replaceAll: boolean, now: string): Promise<void>`, en **una sola transacción** sobre `entities`, `queue` y `meta`:
  1. Lee los `entityId` con operaciones pendientes en `queue`: esas entidades **no se tocan** (el cambio local gana hasta que se envíe).
  2. Por cada `change` cuyo tipo esté en `SERVER_TYPES`: `put({ type: entityType, data: { ...data, id: entityId, version } })`.
  3. Por cada `removed`: `delete(entityId)`.
  4. Si `replaceAll`: borra las entidades de `SERVER_TYPES` que no estén en `changes` (salvo las protegidas del punto 1).
  5. Guarda el cursor nuevo y `last-verified-at = now`.
- `purgeHousehold(): Promise<void>`: vacía `entities` (todas las de `SERVER_TYPES` y `attachment`), `blobs`, `queue`, los registros de `meta` cuya clave empiece por `conflict:` o `pull-cursor:`, y borra `last-verified-at`.

## `sync/pull.ts`
- `pullNow(adapter, deviceId, householdId, now = new Date().toISOString()): Promise<'ok' | 'revoked' | 'unsupported' | 'offline'>`:
  - sin `adapter.pull` → `'unsupported'`;
  - lee el cursor; llama a `adapter.pull(householdId, deviceId, cursor)`;
  - `applyPull(householdId, res, cursor === null || res.cursorExpired, now)` → `'ok'`;
  - si lanza `SyncHttpError` con `status 404` → `purgeHousehold()` → `'revoked'`;
  - cualquier otro error → `'offline'` (no borra nada).
- `isCopyExpired(lastVerifiedAt: string | null, now: Date, days = 30): boolean`: `true` solo si hay fecha y han pasado más de `days` días (Q-16). Sin fecha (nunca sincronizado) → `false`.

## Pruebas `sync/pull.test.ts` (vitest; `fake-indexeddb` ya está activo; antes de cada prueba vacía las stores con `resetAll()` de `../storage/repo`)
Usa un adaptador simulado `{ push: vi.fn(), pull: vi.fn() }` y siembra entidades con `openDb()`.
1. Copia inicial: guarda los cambios con `id` y `version` en `data`, guarda el cursor y `last-verified-at`; borra una tarea local que el servidor no envía; **no** borra un `member` ni un `attachment`.
2. Incremental con cursor: llama a `pull` con el cursor guardado; `removed` (`deleted` y `revoked`) borra esas entidades.
3. Una entidad con operación pendiente en `queue` no se sobrescribe ni se borra.
4. `cursorExpired: true` sustituye la copia (como la inicial) y conserva la cola.
5. 404 → `'revoked'`: entidades, fotos, cola, conflictos y cursor borrados.
6. Error de red → `'offline'` y nada cambia.
7. `isCopyExpired`: `null` → false; hace 29 días → false; hace 31 días → true.

Ejecuta en `prototype/`: `npx tsc -b` y `npx vitest run src/core/sync/pull.test.ts` hasta que pasen.
