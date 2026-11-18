# TASK-011 (B4) · Datos del acceso: cuentas, códigos, sesiones y restablecimientos

Actúas como **agente de backend**. Crea SOLO `server/src/auth/store.ts` y `server/test/auth-store.test.ts`. No leas otros archivos salvo: `server/migrations/003_auth.sql` (las tablas), las líneas 1-20 de `server/src/db.ts` (forma de `db`) y las 15 primeras de `server/test/app.test.ts` (cómo se abre la base en pruebas: `openDb()` en memoria).

**Si una prueba falla, corrige el código: nunca cambies la aserción.** Todas las consultas **parametrizadas** (`$1`, `$2`…); nunca concatenes valores en el SQL.

## Lo que ya existe
```ts
// '../db.ts': openDb() → { query(text, params?) → Promise<unknown[]>; transaction(fn) ; close() }
// '../auth/crypto.ts': sha256Hex(v), randomToken(), hmacCode(secret, email, code), safeEqualHex(a, b)
// tabla accounts(id UUID, display_name TEXT, is_minor BOOLEAN)
```
Tipo de `db` en este archivo: `type Db = { query: (text: string, params?: unknown[]) => Promise<unknown[]> }`.

## API
```ts
export interface AccountRow { id: string; name: string; email: string; emailVerified: boolean; passwordHash: string | null }
export async function findAccountByEmail(db: Db, email: string): Promise<AccountRow | null>      // por lower(email)
export async function findAccountById(db: Db, id: string): Promise<AccountRow | null>
export async function createAccount(db: Db, input: { name: string; email: string; passwordHash: string | null; verified: boolean }): Promise<AccountRow>
   // inserta en accounts (id = gen_random_uuid() o crypto.randomUUID()) y en credentials, en una transacción si db la tiene; email guardado en minúsculas
export async function setPassword(db: Db, accountId: string, hash: string | null): Promise<void>
export async function markVerified(db: Db, accountId: string): Promise<void>        // email_verified_at = now() si es null

export async function saveCode(db: Db, input: { email: string; purpose: 'login' | 'verify'; codeHash: string; ttlMs: number }): Promise<void>
   // marca como consumidos (consumed_at = now()) los códigos vivos anteriores del mismo email y propósito, e inserta el nuevo
export async function checkCode(db: Db, input: { email: string; purpose: 'login' | 'verify'; codeHash: string; maxAttempts: number }): Promise<boolean>
   // toma el código vivo más reciente (no consumido, no caducado, attempts < maxAttempts); si no hay → false.
   // si el hash coincide (safeEqualHex) → lo marca consumido y devuelve true; si no → attempts + 1 y false.

export async function createSession(db: Db, input: { accountId: string; ttlMs: number; userAgent?: string }): Promise<{ token: string; expiresAt: Date }>
   // token = randomToken(); guarda solo sha256Hex(token)
export async function findSession(db: Db, token: string): Promise<{ sessionId: string; accountId: string; expiresAt: Date } | null>
   // por hash; null si revocada o caducada
export async function touchSession(db: Db, sessionId: string, ttlMs: number): Promise<Date>   // last_seen_at = now(), expires_at = now() + ttl; devuelve la nueva caducidad
export async function revokeSession(db: Db, token: string): Promise<void>
export async function revokeAllSessions(db: Db, accountId: string, exceptSessionId?: string): Promise<void>

export async function createReset(db: Db, accountId: string, ttlMs: number): Promise<string>   // devuelve el token en claro; guarda su hash
export async function consumeReset(db: Db, token: string): Promise<string | null>              // accountId si vivo y sin usar (y lo marca usado); si no, null

export async function linkIdentity(db: Db, provider: 'google' | 'apple', subject: string, accountId: string): Promise<void>
export async function findIdentity(db: Db, provider: 'google' | 'apple', subject: string): Promise<string | null>   // accountId
```
Para fechas en SQL usa `now() + ($n || ' milliseconds')::interval` con el ttl como texto, o calcula la fecha en JS y pásala como parámetro ISO; lo que te resulte más claro, pero **parametrizado**.

## Pruebas (base en memoria con `openDb()`; no hace falta `seed`)
- `createAccount` + `findAccountByEmail('ANA@Ejemplo.es')` la encuentra; un segundo `createAccount` con el mismo correo en otra capitalización **falla** (índice único).
- `saveCode` + `checkCode` con el hash bueno → `true`; reutilizarlo → `false`.
- Tres hashes malos y luego el bueno con `maxAttempts: 3` → el bueno ya da `false`.
- Pedir un código nuevo invalida el anterior: el hash del primero ya da `false`.
- Código caducado (`ttlMs: -1000`) → `false`.
- `createSession` + `findSession(token)` → la sesión; en la base no aparece el token en claro (consulta la tabla y comprueba que `token_hash !== token`); `revokeSession` → `findSession` da `null`; caducada → `null`.
- `revokeAllSessions(account, except)` deja viva solo la exceptuada.
- `createReset` + `consumeReset` → el id; segunda vez → `null`.
- `linkIdentity` + `findIdentity` → el id; otro `subject` → `null`.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix server test 2>&1 | tail -15` y `npm --prefix server run typecheck 2>&1 | tail -10`. Repite hasta que pasen.
