# TASK-005 (F2) · Adaptador HTTP para enviar operaciones

Actúas como **agente de frontend**. Crea SOLO dos archivos nuevos: `prototype/src/core/sync/httpAdapter.ts` y `prototype/src/core/sync/httpAdapter.test.ts`. No edites ningún otro archivo. No leas archivos largos: todo lo que necesitas está aquí.

## Contexto (no hace falta leerlo)
- `prototype/src/core/sync/adapter.ts`:
  ```ts
  import type { Operation, OpResult } from '../model';
  export interface SyncAdapter { push(deviceId: string, ops: Operation[]): Promise<Record<string, OpResult>>; }
  ```
- `Operation` (en `../model`): `{ operationId, scopeId, entityId, entityType, action, baseVersion: number | null, dependsOn: string[], payload: unknown, createdAt }`.
- Servidor: `POST {baseUrl}/sync/push`, cabeceras `content-type: application/json` y `x-test-account: <uuid>`, cuerpo `{ deviceId, operations }`. Respuesta 200 `{ results: { [operationId]: OpResult } }`. Errores: 400 `{ code: 'VALIDATION_FAILED' }`, 401 `{ code: 'UNAUTHENTICATED' }`, 500.
- En el cliente cada `payload` lleva también `id` y `version` locales; el servidor guarda la versión aparte y el esquema de perfil rechaza campos extra.

## Qué escribir
1. `export function toWireOperation(op: Operation): Operation`: devuelve una copia en la que, si `payload` es un objeto plano, se quitan sus claves `id` y `version`. No modifica `op`.
2. `export class SyncHttpError extends Error` con `status: number` y `code: string | null`.
3. `export function createHttpAdapter(opts: { baseUrl: string; accountId: string; fetchFn?: typeof fetch }): SyncAdapter`:
   - quita la barra final de `baseUrl`;
   - `push` envía `{ deviceId, operations: ops.map(toWireOperation) }`;
   - si `res.ok`, devuelve `body.results`;
   - si no, lanza `SyncHttpError` con el `status` y el `code` del cuerpo (o `null` si el cuerpo no es JSON);
   - un fallo de red se deja propagar tal cual (el motor ya reintenta).
4. Pruebas con un `fetchFn` simulado (`vi.fn`), con `describe`/`it` de vitest:
   - URL, método, cabeceras y cuerpo correctos (sin `id` ni `version` en el payload, y la operación original intacta);
   - `baseUrl` con barra final;
   - 200 devuelve los resultados;
   - 400 lanza `SyncHttpError` con `status 400` y `code 'VALIDATION_FAILED'`;
   - 500 con cuerpo no JSON lanza `SyncHttpError` con `code null`;
   - error de red se propaga;
   - `toWireOperation` no toca payloads que no son objetos (por ejemplo `null`).

Ejecuta en `prototype/`: `npx tsc -b` y `npx vitest run src/core/sync/httpAdapter.test.ts` hasta que pasen.
