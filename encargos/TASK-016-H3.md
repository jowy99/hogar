# TASK-016 (H3) · Pruebas de las rutas de hogar

Actúas como **agente de backend**. Crea SOLO `server/test/households-routes.test.ts`. **No cambies el código del servidor ni otras pruebas**: si una prueba falla por un fallo del servidor, déjala fallando y explícalo en tu respuesta. Lee solo la sección CON-07 de `CONTRACTS.md`, las líneas 1-60 de `server/test/auth-routes.test.ts` (modelo: `setup`, `signUp`, `lastCode`, `sid`, `body`) y las 30 primeras de `server/src/households/routes.ts`.

## Montaje
```ts
import { test } from 'node:test'
import * as assert from 'node:assert/strict'
import { openDb } from '../src/db.ts'
import { buildApp } from '../src/app.ts'
import { createMemoryMailer } from '../src/auth/mailer.ts'
const ORIGIN = 'http://localhost:5173'
// app completa con acceso real y sin identidad de prueba:
const db = await openDb(); const mailer = createMemoryMailer()
const app = buildApp({ db, allowTestIdentity: false, corsOrigins: [ORIGIN], auth: { mailer, codeSecret: 'secreto-de-prueba', appUrl: ORIGIN, secureCookie: false } })
```
Helper `signUp(name, email)`: `POST /auth/register` `{ name, email, password: 'una frase larga y segura' }` (cabecera `origin: ORIGIN`) → 202; toma el código de 6 cifras de `mailer.sent.at(-1).text`; `POST /auth/code/verify` `{ email, code, purpose: 'verify' }` → 200; devuelve `{ cookie: 'sid=<token>', id: body.account.id }` (el token va entre `sid=` y el primer `;` de `set-cookie`).
Todas las peticiones con `headers: { cookie, origin: ORIGIN }`. Cierra `app` y `db` al final de cada prueba.

## Pruebas (una por punto)
1. Crear hogar → 201 `{ household: { id, name }, role: 'admin' }`; `GET /households/:id/members` → la creadora como `admin`.
2. Crear hogar con nombre vacío → 400 `VALIDATION_FAILED` `field: 'name'`; sin cookie → 401.
3. Límite: con `HOUSEHOLDS_PER_ACCOUNT` por defecto (3), el 4.º hogar → 403 `HOUSEHOLD_LIMIT`.
4. Una cuenta ajena: `GET /households/:id/members` → 404 `NOT_FOUND` (no 403).
5. Invitar: la admin `POST /households/:id/invitations` `{ role: 'adult' }` → 201 con `token` y `url` que contiene `#invitacion=`; con `role: 'minor'` → 400.
6. Otra cuenta: `POST /invitations/preview` `{ token }` → 200 con `householdName` e `invitedBy`; `POST /invitations/accept` → 200 y aparece en `members` como `adult`; repetir accept → 404 `INVALID_INVITATION`.
7. Un adulto no puede invitar → 403 `FORBIDDEN`; tampoco cambiar roles → 403.
8. La admin intenta irse siendo la única admin (`DELETE /households/:id/members/<su id>`) → 409 `LAST_ADMIN`; tras hacer admin al adulto (`PATCH …/members/:accountId` `{ role: 'admin' }` → 200), puede irse → 204.
9. Un adulto puede salir por sí mismo → 204, y después `GET …/members` con su cookie → 404.
10. Revocar: la admin crea una invitación, la lista (`GET …/invitations` la incluye), la revoca (`DELETE …/invitations/:invId` → 204) y aceptarla → 404 `INVALID_INVITATION`.
11. Un token inventado en `preview` → 404 `INVALID_INVITATION`.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix server test 2>&1 | tail -30` y `npm --prefix server run typecheck 2>&1 | tail -10`.
