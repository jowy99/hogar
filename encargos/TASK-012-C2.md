# TASK-012 (C2) · Proveedor de acceso que llama al servidor

Actúas como **agente de frontend**. Crea SOLO `prototype/src/state/authHttp.ts` y `prototype/src/state/authHttp.test.ts`. Lee solo las líneas 1-25 de `prototype/src/state/auth.ts` y la sección «CON-06 · Acceso y sesiones» de `CONTRACTS.md`.

## Qué hacer
`export function createHttpAuth(opts: { baseUrl: string; fetchFn?: typeof fetch; now?: () => Date }): AuthProvider` que cumple la interfaz `AuthProvider` de `./auth` llamando al servidor. Todas las peticiones: `method: 'POST'`, `credentials: 'include'`, `headers: { 'content-type': 'application/json' }`, cuerpo JSON. `baseUrl` sin barra final.

| Método | Ruta y cuerpo | Éxito |
|---|---|---|
| `loginWithPassword(email, password)` | `/auth/login` `{ email, password }` | sesión con `method: 'password'` |
| `requestCode(email)` | `/auth/code/request` `{ email, purpose: 'login' }` | `202` → `{ ok: true }` (sin `demoCode`) |
| `verifyCode(email, code)` | `/auth/code/verify` `{ email, code, purpose: 'login' }` | sesión con `method: 'code'` |
| `register({ name, email, password })` | `/auth/register` | `201` → sesión con `method: 'password'` |
| `requestPasswordReset(email)` | `/auth/password/forgot` `{ email }` | siempre `{ ok: true }`, aunque falle la red |
| `withProvider(p)` | — | `{ ok: false, error: 'Entrar con Google o Apple estará disponible más adelante.' }` sin llamar al servidor |

`appleEnabled` = `false`.

La sesión se construye con la respuesta `{ account: { id, name, email } }`: `{ accountId: account.id, name: account.name, email: account.email, method, since: (opts.now?.() ?? new Date()).toISOString() }`.

### Errores → texto (por el `code` de la respuesta)
- `INVALID_CREDENTIALS` → `'Correo o contraseña incorrectos.'`
- `INVALID_CODE` → `'Código incorrecto o caducado.'`
- `REGISTRATION_FAILED` → `'No se ha podido crear la cuenta. Si ya tienes una, entra o recupera la contraseña.'`
- `VALIDATION_FAILED` → según `field`: `password` → `'La contraseña no cumple los requisitos.'`; `email` → `'Revisa el correo.'`; `name` → `'Escribe tu nombre.'`
- `RATE_LIMITED` → `'Demasiados intentos. Espera unos minutos y vuelve a probar.'`
- Fallo de red (`fetch` lanza) → `'No hay conexión. Vuelve a probar cuando tengas red.'`
- Cualquier otro → `'Algo ha fallado. Vuelve a probar.'`
Si la respuesta no es JSON válido, trátala como «cualquier otro».

## Pruebas (`authHttp.test.ts`, con un `fetchFn` simulado con `vi.fn`)
1. `loginWithPassword` envía `POST` a `https://api.test/auth/login` con `credentials: 'include'` y el cuerpo esperado; con `200` devuelve la sesión (con `since` de `now`).
2. `401 INVALID_CREDENTIALS` → el texto de credenciales.
3. `requestCode` con `202` → `{ ok: true }` y sin `demoCode`.
4. `verifyCode` con `200` → sesión con `method: 'code'`.
5. `register` con `201` → sesión; con `409 REGISTRATION_FAILED` → su texto; con `400 { code: 'VALIDATION_FAILED', field: 'password' }` → su texto.
6. `429 RATE_LIMITED` → su texto.
7. `fetch` que lanza → el texto de conexión.
8. `requestPasswordReset` con `fetch` que lanza → `{ ok: true }`.
9. `withProvider('google')` → el texto de «más adelante» y `fetchFn` no se llama.
10. Respuesta `500` con cuerpo que no es JSON → `'Algo ha fallado. Vuelve a probar.'`

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run build 2>&1 | tail -20`, `npm --prefix prototype run lint 2>&1 | tail -10` y `npm --prefix prototype test 2>&1 | tail -20`.
