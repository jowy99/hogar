# TASK-016 (H4) · Cliente de hogares para la app

Actúas como **agente de frontend**. Crea SOLO `prototype/src/state/householdApi.ts` y `prototype/src/state/householdApi.test.ts`. Lee solo la sección CON-07 de `CONTRACTS.md` y `prototype/src/state/authHttp.ts` (modelo: misma forma de `post`, errores y pruebas con `Response` reales). **Si una prueba falla, corrige el código, nunca la aserción.**

## Qué hacer
```ts
export type HouseholdRole = 'admin' | 'adult' | 'minor'
export type Member = { accountId: string; name: string; role: HouseholdRole }
export type ApiResult<T> = { ok: true; data: T } | { ok: false; code: string; error: string }
export function createHouseholdApi(opts: { baseUrl: string; fetchFn?: typeof fetch }): HouseholdApi
```
Todas las peticiones con `credentials: 'include'`; las que llevan cuerpo, con `content-type: application/json`. `baseUrl` sin barra final. Si `fetch` lanza → `{ ok: false, code: 'OFFLINE', error: 'No hay conexión. Vuelve a probar cuando tengas red.' }`. Respuesta vacía (204) → `data: null`.

Métodos (ruta y método según CON-07):
- `create(name)` → `POST /households` → `{ household: { id, name }, role }`
- `members(householdId)` → `GET /households/:id/members` → `Member[]` (devuelve directamente el array `members`)
- `rename(householdId, name)` → `PATCH /households/:id`
- `invite(householdId, role: 'admin' | 'adult')` → `POST /households/:id/invitations` → `{ id, role, expiresAt, url }`
- `invitations(householdId)` → `GET /households/:id/invitations` → array
- `revoke(householdId, invitationId)` → `DELETE /households/:id/invitations/:invId`
- `preview(token)` → `POST /invitations/preview` `{ token }` → `{ householdName, invitedBy, role }`
- `accept(token)` → `POST /invitations/accept` `{ token }` → `{ household: { id, name }, role }`
- `setRole(householdId, accountId, role)` → `PATCH /households/:id/members/:accountId` `{ role }`
- `remove(householdId, accountId)` → `DELETE /households/:id/members/:accountId`

Usa `encodeURIComponent` en cada id que vaya en la ruta.

### Errores → texto (por `code`)
- `HOUSEHOLD_LIMIT` → `'Has llegado al número máximo de hogares que puedes crear.'`
- `LAST_ADMIN` → `'El hogar necesita al menos una persona administradora. Nombra a otra antes.'`
- `INVALID_INVITATION` → `'La invitación no es válida: puede que haya caducado o que ya se haya usado.'`
- `ALREADY_MEMBER` → `'Ya formas parte de este hogar.'`
- `EMAIL_NOT_VERIFIED` → `'Confirma tu correo antes de invitar o unirte a un hogar.'`
- `FORBIDDEN` → `'No tienes permiso para hacer esto.'`
- `NOT_FOUND` → `'No se encuentra el hogar.'`
- `VALIDATION_FAILED` → `'Revisa los datos.'`
- `RATE_LIMITED` → `'Demasiados intentos. Espera unos minutos y vuelve a probar.'`
- `UNAUTHENTICATED` → `'Tu sesión ha caducado. Vuelve a entrar.'` y además emite `globalThis.dispatchEvent?.(new Event('sesion-caducada'))`.
- otro o sin JSON → `code: 'UNKNOWN'`, `'Algo ha fallado. Vuelve a probar.'`

## Pruebas (con `fetchFn` = `vi.fn` que devuelve `new Response(...)`)
1. `create` envía `POST https://api.test/households` con `credentials: 'include'` y `{ name }`; con 201 devuelve `data.household`.
2. `members` devuelve el array.
3. `invite` devuelve la `url`.
4. `accept` con 409 `ALREADY_MEMBER` → su texto y `code`.
5. `remove` con 204 sin cuerpo → `{ ok: true, data: null }`.
6. `setRole` con 409 `LAST_ADMIN` → su texto.
7. 401 `UNAUTHENTICATED` → su texto y se emite `sesion-caducada` (escucha con `globalThis.addEventListener` y quítalo al final).
8. `fetch` que lanza → `code: 'OFFLINE'`.
9. 500 con cuerpo que no es JSON → `code: 'UNKNOWN'`.
10. Un id con `/` se codifica en la ruta (`members('a/b')` llama a `…/households/a%2Fb/members`).

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run build 2>&1 | tail -20`, `npm --prefix prototype run lint 2>&1 | tail -10` y `npm --prefix prototype test 2>&1 | tail -15`.
