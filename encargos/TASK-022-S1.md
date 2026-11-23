# TASK-022 (S1) · Pruebas del servidor: @usuario, códigos, solicitudes y avisos

UN archivo nuevo: `server/test/people-routes.test.ts`. No cambies código de `src/`.

Copia el arranque de `server/test/households-routes.test.ts` (solo líneas 1-55): `buildTestApp`, `sid` y `signUp`, pero `signUp(ctx, { complete = true, ageBand = 'adult', username })` decide si llama a `/me/complete`. Añade un ayudante:
```ts
const call = (app: FastifyInstance, cookie: string, method: 'GET' | 'POST' | 'PATCH' | 'DELETE', url: string, payload?: unknown, remoteAddress = '10.0.0.1') =>
  app.inject({ method, url, remoteAddress, headers: { cookie, origin: ORIGIN, ...(payload !== undefined ? { 'content-type': 'application/json' } : {}) }, ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}) })
```

Rutas (todas con sesión). Parentescos: partner, parent, child, grandparent, relative, flatmate, other.
- `POST /me/complete {username, ageBand: 'adult'|'teen'}` → 200; 409 `USERNAME_TAKEN`; 409 `ALREADY_COMPLETE`; 400 `VALIDATION_FAILED`.
- `PATCH /me/username {username}` → 200; 409 `USERNAME_TAKEN`; 409 `USERNAME_COOLDOWN`.
- `GET /me/username-available?u=` → `{ valid, available }`.
- `PATCH /me/preferences {theme, mode, askHousehold}` → 200 `{ preferences }`.
- `GET /me` → `{ account: { username, ageBand, isMinor, preferences }, memberships: [{ householdId, householdName, role }] }`.
- `POST /households {name}` → 201 `{ household: { id } }`.
- `POST /households/:id/codes {}` (admin) → 201 `{ code: { id, value, expiresAt } }`.
- `POST /join-requests {code, kinship, role: 'adult'|'minor'}` → 202 `{ request: { id, status: 'pending' } }`; 404 `INVALID_CODE`; 409 `ALREADY_MEMBER` / `ALREADY_REQUESTED`; 403 `PROFILE_INCOMPLETE`; 429 `RATE_LIMITED`.
- `GET /households/:id/join-requests` (admin) → `{ requests: [{ id, name, username, isMinor, kinship, proposedRole }] }`.
- `POST /households/:id/join-requests/:rid/accept {role}` → 204; 400 `MINOR_ROLE`; 404. `…/reject {}` → 204.
- `GET /me/join-requests` → `{ requests: [{ id, status, household }] }`. `DELETE /me/join-requests/:id` → 204.
- `GET /me/notifications` → `{ notifications: [{ kind, data, read }] }`. `POST /me/notifications/read {}` → 204.
- `POST /households/:id/invitations {role}` → 201 `{ token }`. `POST /invitations/accept {token, kinship}` → 200 `{ household, role }`.
- `POST /me/push {endpoint}` → 204 o 400. `GET /push/key` → 503 `PUSH_DISABLED` en estas pruebas.

Una prueba por punto:
1. @usuario: «@Ana_R» se guarda como `ana_r`; otra cuenta con `ANA_R` recibe USERNAME_TAKEN; repetir complete da ALREADY_COMPLETE.
2. @usuario no válidos (400): `ab`, `1ana`, `añá`, `ana-r`, `admin`, 21 letras.
3. Cambio: de `ana_r` a `ana_nueva` da 200; otra cuenta no puede quedarse `ana_r` (TAKEN); un segundo cambio seguido da USERNAME_COOLDOWN.
4. Sin completar el perfil: crear hogar, aceptar enlace y pedir entrada dan 403 PROFILE_INCOMPLETE.
5. Código: formato `XXXX-XXXX-XXXX`; la solicitud da 202; quien pide sigue sin ver el hogar (`GET /households/:id/members` → 404) y su `GET /me` no tiene memberships; en `GET /me/join-requests` está pending y `household` es null.
6. El código es de un solo uso: otra cuenta con el mismo código recibe 404 INVALID_CODE. Y vale en minúsculas y sin guiones (con un código nuevo).
7. Código inventado con forma válida, texto cualquiera y código anulado (`DELETE /households/:id/invitations/:codeId`): los tres dan exactamente el mismo estado y cuerpo.
8. Caducado: pon `UPDATE invitations SET expires_at = now() - interval '1 minute'` con `db.query` → 404 INVALID_CODE.
9. Aceptar: solo admin (un miembro adulto recibe 403; alguien ajeno, 404). Tras aceptar con `adult`, la persona está en members con su kinship y role adult, y recibe el aviso `request_accepted`.
10. Aceptar con role `admin` → 400. Aceptar dos veces → la segunda 404.
11. Rechazar: la persona no entra, su solicitud queda `rejected`, recibe `request_rejected`, y `household` sigue null.
12. Una cuenta `teen`: no crea hogar (403 MINOR_NOT_ALLOWED); pide como `adult` pero la solicitud figura `proposedRole: 'minor'`; aceptarla como adult da 400 MINOR_ROLE y como minor 204; después `PATCH /households/:id/members/:accountId {role:'adult'}` da 400 MINOR_ROLE.
13. Una cuenta `teen` acepta un enlace de rol `adult` → entra como `minor`.
14. Enlace: entra directo, guarda kinship y el admin recibe un aviso `joined` con el nombre y @usuario. El token de un enlace no sirve como código ni al revés.
15. Avisos al admin: al pedir entrada recibe `join_request` sin leer y un correo (mira `mailer.sent`, destinatario = correo del admin); tras `read`, `read: true`.
16. Ya miembro: pedir con un código nuevo da ALREADY_MEMBER y el código sigue sirviendo a otra cuenta. Con solicitud pendiente: ALREADY_REQUESTED.
17. Límite por cuenta: 10 intentos con códigos inventados dan 404 y el 11.º 429. Límite por IP: con `remoteAddress` fija y 4 cuentas, el intento 31 da 429.
18. Un admin de otro hogar no puede ver, aceptar ni rechazar solicitudes ajenas (404), ni usando su propio hogar en la URL con el id de una solicitud ajena (404).
19. Preferencias: `{theme:'costa', mode:'dark', askHousehold:false}` se guardan y salen en GET /me; `theme:'negro'` da 400.
20. Push: `https://fcm.googleapis.com/fcm/send/abc` da 204; `http://fcm.googleapis.com/x`, `https://localhost/x`, `https://fcm.googleapis.com.malo.es/x` y `https://169.254.169.254/` dan 400.

Para evitar el límite de correos por IP en el registro, pasa `perIpMax: 1000` en la configuración `auth` de `buildApp`.
Ejecuta `npm --prefix server test`. Si una prueba descubre un fallo del servidor, NO cambies la aserción ni el código: déjala fallando y descríbelo. Resume en 5 líneas.
