# Informe del servicio de sincronización · TASK-004

## 1. Alcance y estado

Servidor de sincronización con identidad ficticia (`x-test-account`, desactivada en producción; DEC-06 pendiente), PGlite en memoria. Estado: implementado y probado con datos ficticios; sin despliegue.

## 2. Rutas

| Ruta | Qué hace | Errores |
|------|----------|---------|
| `GET /health` | Devuelve `{ ok: true, version: "0.1.0" }`. No requiere autenticación. | Ninguno. |
| `GET /me` | Devuelve cuenta y hogares. Requiere `x-test-account` con UUID válido de cuenta existente. | 401 `UNAUTHENTICATED` (ausencia, formato o cuenta inexistente). |
| `POST /sync/push` | Aplica operaciones (create, update, delete, markPurchased). Transacción por operación. | 400 `VALIDATION_FAILED` (cuerpo inválido); 500 `INTERNAL_ERROR` (fallo interno). |
| `GET /sync/pull` | Devuelve cambios incrementales o copia inicial. Requiere `householdId` y `deviceId`. | 400 `VALIDATION_FAILED` (parámetros o cursor inválido); 404 `NOT_FOUND` (no es miembro del hogar); 500 `INTERNAL_ERROR`. |
| `DELETE /households/:householdId/members/:accountId` | Quita un miembro del hogar. Solo admin. | 404 `NOT_FOUND` (no es miembro o hogar inexistente); 403 `FORBIDDEN` (no admin o último admin). |
| `POST /attachments` | Reserva una foto para una receta. Idempotente. | 400 `VALIDATION_FAILED`; 404 `NOT_FOUND` (no miembro o receta inexistente); 409 `INVALID_OPERATION_REUSE` (id reutilizado). |
| `PUT /attachments/:id/content` | Sube el contenido de la foto. Solo el creador. | 400 `VALIDATION_FAILED` (firma, tamaño o mime incorrecto); 403 `FORBIDDEN`; 404 `NOT_FOUND`. |
| `GET /attachments/:id` | Descarga la foto. Solo quien puede ver la receta. | 404 `NOT_FOUND`. |

## 3. Garantías de CON-02

- **Transacción por operación con recibo.** Cada operación corre dentro de `db.transaction()`. Al aplicar, se escribe un recibo en `receipts` (`operation_id`, `payload_hash`, `result`).
- **Hash de la operación completa.** `computePayloadHash` firma el JSON canónico de toda la operación (no solo el payload), incluyendo `operationId`, `entityType`, `baseVersion` y `action`.
- **`INVALID_OPERATION_REUSE`.** Si un `operation_id` ya tiene recibo con `payload_hash` distinto, se rechaza sin escribir nuevo recibo.
- **`waiting_dependency` sin recibo.** Si `dependsOn` hace referencia a operaciones no aplicadas, se devuelve `waiting_dependency` y no se guarda recibo.
- **Conflicto con `current`.** Si `baseVersion` no coincide con la versión actual, se devuelve `conflict` con `{ version, data }`.
- **`markPurchased` idempotente.** Si la entidad ya tiene `purchased: true`, se devuelve `applied` con la versión actual sin incrementarla.
- **Cursor opaco ligado a cuenta y dispositivo.** `encodeCursor({ a: accountId, d: deviceId, s: seq })`. `GET /sync/pull` valida que `a` y `d` coincidan con la cuenta y dispositivo de la petición.
- **`revoked` / `deleted`.** `incrementalPull` marca `reason: 'deleted'` para entidades borradas y `reason: 'revoked'` para entidades que ya no son visibles para la cuenta.
- **`cursorExpired`.** Si `cursor.s < minRetainedSeq`, se devuelve copia completa con `cursorExpired: true`.

## 4. Permisos (CON-01)

- `canSee(viewer, entity)` — decide si la cuenta puede leer la entidad. El dueño siempre ve. Sin audiencia, visible. Exclusión (`excluded`) tiene prioridad. `onlyMe` restringe al dueño. Luego se comprueba `household`, `accounts` y `roles`.
- `canWrite(viewer, entity, action)` — admin y adult siempre pueden. Minor: solo `update` en tarea asignada, `create` y `markPurchased` en `shoppingItem`, nunca `delete`.
- Toda consulta va limitada por hogar (`household_id`) y tipo (`type`). No hay entidad de otro hogar visible.

## 5. Fotos

- **Reserva idempotente.** `POST /attachments` devuelve el estado actual si la reserva ya existe.
- **Firma y tamaño.** `PUT /attachments/:id/content` valida la firma (FF D8 FF para JPEG, 89 50 4E 47 para PNG, ftyp para HEIC), el tamaño reservado y el mime.
- **Borrado de segmentos APP1 (ubicación).** `stripJpegMetadata` recorre segmentos JPEG y elimina APP1 (EXIF/GPS), conservando el resto. Rechaza JPEG truncado.
- **Descarga solo para quien ve la receta.** `GET /attachments/:id` verifica membresía, `canSee` y estado `available`.

## 6. Matriz de pruebas

Los ID son los de la matriz de `reviews/privacy-and-access.md`.

| Caso | Pruebas |
|------|---------|
| `P-01a` | `permissions.test.ts`: Bruno quita a Ana → 204 |
| `P-01b` | `permissions.test.ts`: Bruno intenta quitarse siendo el último administrador → 403. También: Leo (no admin) quita a Nora → 403; Carla → 404 |
| `P-02` | `permissions.test.ts`: Leo excluido → `NOT_FOUND`; `pull.test.ts` pull-05: Leo recibe `revoked` sin datos |
| `P-03` | `access.test.ts`: `onlyMe` → solo la persona propietaria |
| `P-05` | `push.test.ts`: Carla al Hogar Ana → `NOT_FOUND`; `permissions.test.ts`: Ana no modifica una entidad del Hogar Carla; `pull.test.ts` pull-07 → 404; `app.test.ts`: `/me` de Carla no muestra el Hogar Ana |
| `P-06` | `permissions.test.ts`: Nora no edita «Dentista de Nora» (`NOT_FOUND`) y Leo sí; `pull.test.ts` pull-02: Nora no lo recibe |
| `P-07` | `permissions.test.ts`: Nora edita tarea ajena → `FORBIDDEN`, la suya → `applied`; borra artículo → `FORBIDDEN`, lo marca comprado → `applied` |
| `P-08` | Parcial: `pull.test.ts` pull-07 (sin membresía → 404). La purga en el cliente queda para `TASK-005` |
| `P-10` | `attachments.test.ts` 01 a 09 (ubicación eliminada, Nora descarga, Carla → 404, reintento, 409, límites, permisos) |
| `P-14` | `push.test.ts`: reenviar idéntica → mismo resultado |
| `P-15` | `push.test.ts`: mismo id con payload distinto y con otra `baseVersion` → `INVALID_OPERATION_REUSE` |

**Sin cubrir en el servidor:** `P-04` (planificador), `P-09` (cierre de sesión), `P-11` (restricciones, falta modelo de datos), `P-12` (IA) y `P-13` (avisos).

**Otras pruebas de CON-02**, sin caso en la matriz:
- `push.test.ts`: conflicto con `current`, update correcto a v2, `waiting_dependency`, `markPurchased` idempotente, `ENTITY_NOT_FOUND`, cuerpo inválido.
- `pull.test.ts`: pull-01, 03, 04, 06 y 08.
- `app.test.ts`: `/health`, `/me` e identidad inválida.
- `access.test.ts`: el resto de casos de `canSee` y `canWrite`.

## 7. Riesgos y pendientes

- **Identidad real.** `x-test-account` está desactivada en producción (DEC-06 pendiente). El arranque falla si `NODE_ENV === 'production'`.
- **Copia local de 30 días.** Q-16 decidido, falta implementar en cliente.
- **Restricciones y gustos.** Q-09 decidido, falta modelo de datos.
- **IA local.** Q-15, `reviews/ia-local.md`.
- **Retención de `changes`.** `minRetainedSeq` limita la retención. Filas con `seq < minRetainedSeq` se pierden y los clientes deben hacer copia completa.
- **Fotos en la base de datos.** `attachments.bytes` es `bytea`. Se prevé mover a almacenamiento privado en producción.

## 8. Entrega

- **Tarea:** `TASK-004`
- **Archivos:** `server/src/app.ts`, `server/src/sync/push.ts`, `server/src/sync/pull.ts`, `server/src/access.ts`, `server/migrations/001_base.sql`, `server/migrations/002_attachments.sql`, `server/test/{app,push,pull,access,permissions,attachments}.test.ts`
- **Resultado:** 59 pruebas en verde con `npm test`
- **Siguiente responsable:** frontend — `TASK-005`: adaptador real del cliente
