# TASK-012 (A2) · Sesión y proveedor de acceso simulado

Actúas como **agente de frontend**. Crea SOLO `prototype/src/state/auth.ts` y `prototype/src/state/auth.test.ts`. No leas otros archivos.

**Si una prueba falla, corrige el código: nunca cambies la aserción.** Es un **simulador** marcado como tal: imita la API que tendrá el servidor para que las pantallas se puedan construir ya. Nada de esto protege datos reales.

## Lo que ya existe (impórtalo)
```ts
// '../core/authValidation': normalizeEmail, emailError, passwordIssues, codeError, normalizeCode
// '../core/ids': MEMBER_IDS  → objeto con claves 'member-ana', 'member-leo', 'member-nora' y sus UUID
```

## API (exporta todo)
```ts
export type AuthMethod = 'password' | 'code' | 'google' | 'apple'
export interface Session { accountId: string; name: string; email: string; method: AuthMethod; since: string }
export type AuthResult = { ok: true; session: Session } | { ok: false; error: string }

export interface AuthProvider {
  loginWithPassword(email: string, password: string): Promise<AuthResult>
  requestCode(email: string): Promise<{ ok: true; demoCode?: string } | { ok: false; error: string }>
  verifyCode(email: string, code: string): Promise<AuthResult>
  register(input: { name: string; email: string; password: string }): Promise<AuthResult>
  requestPasswordReset(email: string): Promise<{ ok: true }>
  withProvider(p: 'google' | 'apple'): Promise<AuthResult>
  readonly appleEnabled: boolean
}

export const SESSION_KEY = 'sesion'
export function readSession(): Session | null      // de localStorage, validando la forma; null si falta o está mal; try/catch
export function saveSession(s: Session): void       // try/catch
export function clearSession(): void                // try/catch
export function createMockAuth(opts?: { now?: () => number; random?: () => number }): AuthProvider
```

## Comportamiento del simulador (`createMockAuth`)
- Cuentas de demostración (ficticias): `ana@ejemplo.es` → `MEMBER_IDS['member-ana']`, nombre «Ana»; `leo@ejemplo.es` → `MEMBER_IDS['member-leo']`, «Leo». Contraseña de ambas: `una casa tranquila`. Las cuentas que se registran se guardan en memoria del simulador (un `Map`).
- **Errores siempre genéricos** (no revelar si un correo existe): contraseña o correo incorrectos → `'Correo o contraseña incorrectos.'`.
- Validación previa con `authValidation`: correo inválido → su mensaje; en `register`, el primer `passwordIssues` → su mensaje; nombre vacío → `'Escribe tu nombre.'`; correo ya registrado → `'No se ha podido crear la cuenta. Si ya tienes una, entra o recupera la contraseña.'`.
- **Código:** `requestCode` genera 6 cifras con `random` (por defecto `Math.random`), lo guarda con caducidad de 10 minutos (con `now`) y devuelve `demoCode` (solo porque es una demostración). Para un correo que no existe, también responde `ok: true` (sin `demoCode`) para no revelar cuentas. `verifyCode`: correcto y vigente → sesión con `method: 'code'` y el código se borra (un solo uso); incorrecto → `'Código incorrecto o caducado.'`; tras **5 intentos fallidos** se invalida → mismo mensaje.
- `requestPasswordReset` responde siempre `{ ok: true }`.
- `withProvider('google')` → sesión de Ana con `method: 'google'`. `appleEnabled` es `false`; `withProvider('apple')` devuelve `{ ok: false, error: 'Iniciar sesión con Apple estará disponible más adelante.' }`.
- Cada sesión lleva `since: new Date(now()).toISOString()`.

## Pruebas
- Entrar con `ana@ejemplo.es` / `una casa tranquila` → `ok` con el id de Ana; con otra contraseña o un correo desconocido → el mismo mensaje genérico.
- `register` con contraseña corta → mensaje de longitud; correcto → `ok`; repetido → mensaje de cuenta existente; después se puede entrar con esa contraseña.
- Código: `requestCode` + `verifyCode` con el `demoCode` → `ok`; reutilizarlo → error; código caducado (avanza `now` 11 minutos) → error; 5 fallos y luego el bueno → error.
- `requestCode` de un correo desconocido → `ok: true` sin `demoCode`.
- `readSession` con `localStorage` vacío → `null`; con JSON roto → `null`; tras `saveSession` → la misma sesión; `clearSession` → `null`.
  (En vitest, `localStorage` puede no existir: crea en la prueba un objeto mínimo con `getItem`, `setItem` y `removeItem` en `globalThis.localStorage` antes de usarlo.)

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run build 2>&1 | tail -20`; `npm --prefix prototype test -- src/state/auth.test.ts 2>&1 | tail -30`. Repite hasta que pasen.
