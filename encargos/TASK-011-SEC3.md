# TASK-011 (SEC3) · Errores sin detalles internos y cabeceras de seguridad (auditoría S-06 y S-09)

Actúas como **agente de backend**. Modifica SOLO `server/src/app.ts`, `server/src/sync/push.ts` (un punto), `server/test/app.test.ts` (añade pruebas al final) y `prototype/public/.htaccess`. De `app.ts` lee solo las líneas 45-60 y 475-490; de `push.ts` las 270-280; de `app.test.ts` las 40 primeras y las 20 últimas.

**Si una prueba falla, corrige el código: nunca cambies la aserción.**

## 1. Manejador global de errores (`app.ts`, justo después de crear `app` con `Fastify(...)`)
Hoy un error no capturado devuelve el código y el mensaje de PostgreSQL (p. ej. `23505 duplicate key … "entities_pkey"`), que además sirve para saber si un id existe en otro hogar.
```ts
app.setErrorHandler(async (err, request, reply) => {
  const status = typeof err.statusCode === 'number' && err.statusCode >= 400 && err.statusCode < 500 ? err.statusCode : 500
  if (status >= 500) request.log.error(err)
  await reply.status(status).send({ code: status >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST' })
})
```

## 2. Colisión de id (`push.ts`, ~línea 272)
La comprobación previa a crear es `SELECT id FROM entities WHERE id = $1 AND deleted = FALSE`. Si existe una entidad **borrada** con ese id, el `INSERT` choca con la clave primaria y da 500. Quita `AND deleted = FALSE` para que cualquier id ya usado devuelva `VALIDATION_FAILED`.

## 3. Fotos con `nosniff` (`app.ts`, ruta que devuelve los bytes, ~línea 486)
Antes de `reply.type(attachment.mime)`, añade `reply.header('x-content-type-options', 'nosniff')` y `reply.header('content-security-policy', "default-src 'none'")`.

## 4. Cabeceras en la PWA (`prototype/public/.htaccess`)
Dentro del bloque `<IfModule mod_headers.c>` existente, al principio, añade:
```apache
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set Strict-Transport-Security "max-age=31536000"
  Header always set Content-Security-Policy "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; connect-src 'self' https:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
  Header always set Permissions-Policy "camera=(self), geolocation=(), microphone=()"
```

## 5. Pruebas nuevas (`app.test.ts`)
- Un `POST /attachments` con cuerpo no JSON (`content-type: text/plain`) responde con un 4xx o 500 cuyo cuerpo **no** contiene `stack`, `message` ni el texto `TypeError`.
- Crear dos veces una entidad con el mismo id tras borrarla responde `rejected` con `VALIDATION_FAILED` (no 500). Usa los ayudantes que ya usen las pruebas para hacer push (mira las 40 primeras líneas).
- `GET` de una foto existente devuelve la cabecera `x-content-type-options: nosniff` (si las pruebas ya suben una foto en algún sitio, reutiliza ese patrón; si no es sencillo, omite esta prueba y dilo).

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix server test 2>&1 | tail -15` y `npm --prefix server run typecheck 2>&1 | tail -10`. Repite hasta que pasen.
