# TASK-004 (S3) · Permisos por rol y audiencia (CON-01)

Actúas como **agente de backend**. Escribe SOLO en `server/`. Lee `CONTRACTS.md` (CON-01), `reviews/privacy-and-access.md` (filas P-01a, P-01b, P-02, P-06, P-07 de la matriz), `contracts/schemas/audience.json`, `server/src/sync/push.ts`, `server/src/seed.ts` y `server/test/push.test.ts` (copia su estilo y sus constantes). Node ejecuta TypeScript sin compilar: no uses `enum`, `namespace` ni `import x = require()`.

## Qué implementar
1. `server/src/access.ts` con funciones puras (sin base de datos) y sus pruebas en `server/test/access.test.ts`:
   - `canSee(viewer, entity)`: `viewer = { accountId, role }` (`admin|adult|minor`); `entity = { type, data }`. Si `data.audience` no existe → visible para cualquier miembro. Si existe (forma de `audience.json`): `onlyMe` → solo `data.ownerId`; si `excluded` incluye al viewer → no; si `household` → sí; si `accounts` incluye al viewer → sí; si `roles` incluye su rol → sí; si no → no. La persona propietaria (`data.ownerId`) siempre lo ve.
   - `canWrite(viewer, entity, action)`: `admin` y `adult` → sí. `minor` → solo `update` de tareas cuyo `data.assigneeId` es él mismo y `markPurchased` de artículos de compra; nada de `delete` ni de `create` salvo `shoppingItem`.
2. En `push.ts`, para `update`, `delete` y `markPurchased` sobre una entidad existente: si `!canSee` → `rejected NOT_FOUND`; si visible pero `!canWrite` → `rejected FORBIDDEN`. Para `create`: si `!canWrite` → `FORBIDDEN`. Estas comprobaciones van antes de mirar la versión. Guarda recibo también de los rechazos (son resultados definitivos).
3. Ruta `DELETE /households/:householdId/members/:accountId`: solo `admin` del hogar (si no es miembro → 404 `NOT_FOUND`; miembro no admin → 403 `FORBIDDEN`). Si la cuenta a quitar es el **último** administrador → 403 `FORBIDDEN` con `message: 'El hogar necesita al menos un administrador'`. Si no → 204 y borra la membresía.
4. `server/test/permissions.test.ts`, con datos sembrados por el propio test vía `POST /sync/push` como Ana:
   - P-07: Nora hace `update` de una tarea asignada a Ana → `FORBIDDEN`; Nora completa una tarea asignada a ella → `applied`.
   - P-06: evento «Dentista de Nora» con audiencia `{household:false, roles:[], accounts:[Ana, Leo], excluded:[], onlyMe:false}` y `ownerId` Ana; Nora intenta `update` → `NOT_FOUND`; Leo → `applied`.
   - P-02: evento con `household:true` y `excluded:[Leo]`; Leo `update` → `NOT_FOUND`; Bruno → `applied`.
   - Nora intenta `delete` de un artículo de compra → `FORBIDDEN`; `markPurchased` → `applied`.
   - P-01a: Bruno quita a Ana → 204. P-01b: después, Bruno intenta quitarse a sí mismo → 403. Leo (no admin) intenta quitar a Nora → 403. Carla → 404.

Ejecuta `npm test` y `npm run typecheck` en `server/` hasta que pasen todas (las anteriores también).
