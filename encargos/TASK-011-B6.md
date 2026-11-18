# TASK-011 (B6) · Pruebas de las rutas del acceso

Actúas como **agente de backend**. Crea SOLO `server/test/auth-routes.test.ts`. **No cambies el código del servidor**: si una prueba falla por un fallo del servidor, déjala fallando y explícalo en tu respuesta. Lee solo `CONTRACTS.md` (sección CON-06), las líneas 1-40 de `server/src/auth/routes.ts` y las 20 primeras de `server/test/app.test.ts`.

## Montaje de cada prueba
```ts
import Fastify from 'fastify'
import { openDb } from '../src/db.ts'
import { registerAuth } from '../src/auth/routes.ts'
import { createMemoryMailer } from '../src/auth/mailer.ts'
import { createLimiter } from '../src/auth/rateLimit.ts'
// app aislada solo con el acceso:
const db = await openDb(); const mailer = createMemoryMailer(); const app = Fastify()
registerAuth(app, { db, mailer, codeSecret: 'secreto-de-prueba', appUrl: 'https://casa.ejemplo.es', secureCookie: true, google: fakeVerifier }, { perEmail: createLimiter({ max: 5, windowMs: 60000 }), perIp: createLimiter({ max: 100, windowMs: 60000 }), codes: createLimiter({ max: 3, windowMs: 60000 }) })
```
`fakeVerifier` = `async (t) => { if (t === 'bueno') return { subject: 'g-1', email: 'ana@ejemplo.es', emailVerified: true, name: 'Ana' }; if (t === 'sin-verificar') return { subject: 'g-2', email: 'leo@ejemplo.es', emailVerified: false }; throw new Error('INVALID_TOKEN') }`.
Para leer la cookie: `res.headers['set-cookie']` (texto); el token va entre `sid=` y el primer `;`. Para enviarla: cabecera `cookie: 'sid=<token>'`. El código llega en `mailer.sent.at(-1).text` (6 cifras: `/\d{6}/`).
Cierra `app` y `db` al final de cada prueba.

## Pruebas (una por punto)
1. Registro correcto → 201, `account.emailVerified === false`, cookie con `HttpOnly`, `SameSite=Lax` y `Secure`; se ha enviado un correo.
2. Registro con contraseña corta → 400 `{ code: 'VALIDATION_FAILED', field: 'password' }`; con correo inválido → `field: 'email'`; sin nombre → `field: 'name'`.
3. Registro repetido (otra capitalización del correo) → 409 `REGISTRATION_FAILED`.
4. `GET /auth/session` con la cookie del registro → 200 con la cuenta; sin cookie → 401 `UNAUTHENTICATED`.
5. Login correcto → 200 y cookie; contraseña mala → 401 `INVALID_CREDENTIALS`; correo que no existe → **el mismo** 401 `INVALID_CREDENTIALS`.
6. Límite: 5 logins fallidos del mismo correo y el 6.º → 429 `RATE_LIMITED` con cabecera `retry-after`.
7. Código: `POST /auth/code/request` (login) → 202 y correo enviado; `verify` con el código → 200 y cookie; reutilizarlo → 401 `INVALID_CODE`; para un correo inexistente, `request` → 202 **sin** correo enviado.
8. Verificar correo: tras registrarse, `code/verify` con `purpose: 'verify'` y el código del correo de registro → `account.emailVerified === true`.
9. Google: token `'bueno'` sin cuenta previa → 200, `created: true`; segunda vez → `created: false` y misma `account.id`; token `'malo'` → 401 `INVALID_TOKEN`; `'sin-verificar'` → 401 `INVALID_TOKEN`.
10. Secuestro previo: registrar `ana@ejemplo.es` con contraseña (sin verificar), entrar con Google `'bueno'` → la cuenta queda verificada y **la contraseña ya no sirve** (login → 401) y la sesión del registro ya no vale (`/auth/session` con esa cookie → 401).
11. Sin `apple` en las dependencias → `POST /auth/oauth/apple` → 503 `PROVIDER_DISABLED`.
12. Restablecer: `password/forgot` → 202 y correo con un enlace que contiene `#restablecer=`; extrae el token (`decodeURIComponent` de lo que va tras `restablecer=`); `password/reset` con contraseña nueva → 200; la antigua ya no entra; la nueva sí; reutilizar el token → 401 `INVALID_TOKEN`; las sesiones anteriores quedan revocadas.
13. `POST /auth/logout` con cookie → 204, cookie con `Max-Age=0`; después `/auth/session` con la cookie vieja → 401.
14. En la base no hay tokens ni códigos en claro: tras un login, `SELECT token_hash FROM sessions` no contiene el token de la cookie; `SELECT code_hash FROM login_codes` no contiene el código enviado.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix server test 2>&1 | tail -30` y `npm --prefix server run typecheck 2>&1 | tail -10`.
