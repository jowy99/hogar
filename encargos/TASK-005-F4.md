# TASK-005 (F4) · Subir fotos en dos pasos

Actúas como **agente de frontend**. Toca SOLO estos archivos:
- edita `prototype/src/core/sync/httpAdapter.ts` y `prototype/src/core/sync/httpAdapter.test.ts`, solo para **añadir** lo indicado (no cambies lo que ya hay);
- crea `prototype/src/core/sync/uploads.ts` y `prototype/src/core/sync/uploads.test.ts`.

No leas otros archivos: lo que necesitas está aquí.

## Contexto
- `httpAdapter.ts` ya exporta `SyncHttpError` (`status`, `code`), `createHttpAdapter({ baseUrl, accountId, fetchFn? })` y una función interna `httpError(res)` que crea el error a partir de la respuesta. El objeto devuelto tiene `push` y `pull`; `baseUrl` ya está sin barra final y `fetchFn` resuelto.
- Servidor:
  - `POST {baseUrl}/attachments` con JSON `{ attachmentId, householdId, recipeId, mime, size }`. Devuelve 200 `{ attachmentId, status: 'uploading' | 'available' }`. Es idempotente. Errores: 400, 403, 404, 409.
  - `PUT {baseUrl}/attachments/{id}/content` con el binario y `content-type` igual al `mime`. Devuelve 200 `{ attachmentId, status: 'available' }`. Repetirlo con la foto ya disponible devuelve 200.
  - Las dos rutas llevan la cabecera `x-test-account`.
- Adjunto local (`Attachment` en `../model`): `{ id, recipeId, mime, size, status: 'local' | 'subiendo' | 'disponible' }`.

## 1. `httpAdapter.ts`
Añade al objeto que devuelve `createHttpAdapter`:
- `reserveAttachment(input: { attachmentId: string; householdId: string; recipeId: string; mime: string; size: number }): Promise<'uploading' | 'available'>`
- `uploadAttachment(id: string, blob: Blob, mime: string): Promise<void>`

Si la respuesta no es `ok`, lanzan `await httpError(res)`. Exporta también:

```ts
export type HttpAdapter = ReturnType<typeof createHttpAdapter>
```

Si TypeScript no deja añadir métodos por el tipo de retorno `SyncAdapter`, cambia el tipo de retorno a:

```ts
SyncAdapter & {
  reserveAttachment(...): ...;
  uploadAttachment(...): ...
}
```

Pruebas nuevas con `fetchFn` simulado:
- URL, método, cabeceras y cuerpo de las dos llamadas;
- un 404 lanza `SyncHttpError`.

## 2. `uploads.ts`
```ts
export interface PhotoStore {
  listPending(): Promise<Attachment[]>        // status 'local' o 'subiendo'
  getBlob(id: string): Promise<Blob | undefined>
  setStatus(id: string, status: Attachment['status']): Promise<void>
}
export interface Uploader {
  reserveAttachment(input: { attachmentId: string; householdId: string; recipeId: string; mime: string; size: number }): Promise<'uploading' | 'available'>
  uploadAttachment(id: string, blob: Blob, mime: string): Promise<void>
}
export async function uploadPendingPhotos(uploader: Uploader, store: PhotoStore, householdId: string):
  Promise<{ uploaded: string[]; waiting: string[]; failed: string[] }>
```

Para cada adjunto pendiente, en orden:
1. Sin blob → `failed`.
2. `setStatus(id, 'subiendo')`.
3. Reserva:
   - si devuelve `'available'` → `setStatus(id, 'disponible')` → `uploaded`;
   - si no, `uploadAttachment` → `setStatus(id, 'disponible')` → `uploaded`.
4. Si se lanza `SyncHttpError` con `status` 404 → `setStatus(id, 'local')` → `waiting`. La receta aún no ha llegado al servidor; se reintenta en la siguiente sincronización.
5. Si se lanza `SyncHttpError` con otro `status` (400, 403 o 409) → `setStatus(id, 'local')` → `failed`. Sigue con el siguiente adjunto.
6. Cualquier otro error, de red por ejemplo → `setStatus(id, 'local')`, añade este y **todos los que quedan** a `waiting` y para: sin red no tiene sentido seguir.

Importa `SyncHttpError` desde `./httpAdapter` y `Attachment` desde `../model`.

Pruebas en `uploads.test.ts` con objetos simulados (`vi.fn`):
- sube dos fotos;
- reserva `'available'` no vuelve a subir;
- 404 queda en `waiting` con estado `'local'`;
- 403 queda en `failed` y sigue con la siguiente;
- un error de red para y deja el resto en `waiting`;
- sin blob → `failed`;
- comprueba el orden de las llamadas a `setStatus`.

Ejecuta en `prototype/`: `npx tsc -b` y `npx vitest run src/core/sync` hasta que pasen.
