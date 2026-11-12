# TASK-004 (S5) · Subida de fotos (CON-02, fotos)

Actúas como **agente de backend**. Escribe SOLO en `server/`. Lee `CONTRACTS.md` (último párrafo de CON-02), `contracts/schemas/attachment.json`, `server/src/access.ts`, `server/src/app.ts` y `server/test/pull.test.ts` (copia su estilo, constantes y la forma de sembrar datos con `POST /sync/push`). Node ejecuta TypeScript sin compilar: nada de `enum`, `namespace` ni `import x = require()`. Sin dependencias nuevas.

## Migración `server/migrations/002_attachments.sql`
Tabla `attachments` (`id uuid pk`, `household_id uuid`, `recipe_id uuid`, `mime text`, `size int`, `status text check in ('uploading','available')`, `bytes bytea null`, `created_by uuid`, `created_at timestamptz default now()`).

## Rutas
1. `POST /attachments` con cuerpo `{ attachmentId, householdId, recipeId, mime, size }` (valida `mime` y `size` con los mismos límites que `attachment.json`; si no, 400 `VALIDATION_FAILED`). La receta debe existir en ese hogar y la cuenta debe poder verla (`canSee`) y escribirla (`canWrite(..., 'update')`); si no la ve o no es del hogar → 404 `NOT_FOUND`; si la ve pero no puede escribir → 403 `FORBIDDEN`. Reservar es **idempotente**: si ya existe una reserva con ese id para la misma receta, devuelve 200 con su estado; si el id existe para otra receta → 409 `{ code: 'INVALID_OPERATION_REUSE' }`. Respuesta `{ attachmentId, status }`.
2. `PUT /attachments/:id/content` con el cuerpo binario (`content-type` igual al `mime` reservado; registra un parser de Fastify para `image/jpeg`, `image/png` e `image/heic` que entregue un `Buffer`, con `bodyLimit` de 5 242 880 bytes). Solo quien reservó. Comprueba la firma del archivo (JPEG `FF D8 FF`, PNG `89 50 4E 47`; HEIC: `ftyp` en el byte 4) y que el tamaño coincide con lo reservado; si no → 400 `VALIDATION_FAILED`. **Quita los metadatos de ubicación de los JPEG** eliminando los segmentos APP1 (`FF E1`) antes del primer `FF DA` (función pura `stripJpegMetadata(buf): Buffer` en `server/src/attachments/strip.ts`). Guarda los bytes y pasa a `available`. Repetir la subida de una foto ya `available` → 200 sin cambios (reintento seguro).
3. `GET /attachments/:id` → los bytes con su `content-type` si la cuenta puede ver la receta; si no (o no existe) → 404.

## Pruebas `server/test/attachments.test.ts`
JPEG mínimo de prueba construido en el test: `FF D8`, un segmento APP1 con el texto `Exif\0\0GPS-FICTICIO`, un APP0 corto, `FF DA` y unos bytes, `FF D9`. Casos:
1. Ana reserva y sube la foto de una receta; `GET` como Ana devuelve bytes **sin** `GPS-FICTICIO` y que siguen empezando por `FF D8`.
2. Nora (receta visible para el hogar) puede descargarla; Carla → 404.
3. Reintento: reservar otra vez el mismo id → 200; subir otra vez → 200 y los bytes no cambian.
4. Mismo id para otra receta → 409.
5. Tamaño reservado de 6 MB → 400; firma PNG con mime `image/jpeg` → 400.
6. Nora intenta reservar una foto para la receta → 403 (los menores no editan recetas).
7. Pruebas unitarias de `stripJpegMetadata`: elimina APP1, conserva el resto, no toca bytes sin APP1.

Ejecuta `npm test` y `npm run typecheck` en `server/` hasta que pasen todas.
