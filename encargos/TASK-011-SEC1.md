# TASK-011 (SEC1) · Identidad de prueba solo si se pide y servidor solo en local (auditoría S-01)

Actúas como **agente de backend**. Modifica SOLO `server/src/server.ts`, `server/package.json`, `server/src/app.ts` (solo el bloque que comprueba `NODE_ENV` dentro de `buildApp`, líneas ~49-52) y `server/README.md` (añade una sección al final). No leas otros archivos.

Problema (auditoría S-01, crítica): la identidad es la cabecera `x-test-account` con un UUID. Solo se bloquea si `NODE_ENV === 'production'`; con `npm start` sin esa variable cualquiera que conozca un UUID de semilla (son predecibles) es esa cuenta, y el servidor escucha en `0.0.0.0`.

1. **`app.ts`**: sustituye la comprobación de `NODE_ENV` por esta, que exige activarlo de forma explícita (las pruebas lo pasan como opción):
```ts
export function buildApp({ db, minRetainedSeq = 0, corsOrigins, allowTestIdentity = process.env.ALLOW_TEST_IDENTITY === '1' }: { db: DB; minRetainedSeq?: number; corsOrigins?: string[]; allowTestIdentity?: boolean }): FastifyInstance {
  …
  if (!allowTestIdentity || process.env.NODE_ENV === 'production') {
    throw new Error('Identidad de prueba desactivada: arranca con ALLOW_TEST_IDENTITY=1 solo en local (proveedor de identidad pendiente, DEC-06).');
  }
```
   (Conserva el resto de la firma y del cuerpo tal cual.)
2. **Pruebas**: las pruebas llaman a `buildApp({ db … })`. Para no tocarlas una a una, cambia el script `test` de `server/package.json` (sí puedes tocar ese archivo) a `"ALLOW_TEST_IDENTITY=1 node --test --experimental-strip-types"`.
3. **`server.ts`**: escucha en `process.env.HOST ?? '127.0.0.1'` en lugar de `'0.0.0.0'`, y cambia el mensaje de arranque a `` `Servidor de pruebas en http://${host}:${port} (identidad ficticia; no publicar)` ``.
4. **`README.md`**: sección «Arranque local» con: `ALLOW_TEST_IDENTITY=1 npm start`; que escucha solo en 127.0.0.1 (usa `HOST=0.0.0.0` solo en una red de confianza para probar desde el móvil); y que **no se debe publicar** este servidor hasta tener proveedor de identidad (DEC-06).
5. Si el script `start` o `dev` de `package.json` no lleva la variable, añádela también: `"start": "ALLOW_TEST_IDENTITY=1 node --experimental-strip-types src/server.ts"` y lo mismo en `dev`.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix server test 2>&1 | tail -15` (deben pasar las 112) y `npm --prefix server run typecheck 2>&1 | tail -10`.
