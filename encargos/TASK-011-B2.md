# TASK-011 (B2) · Criptografía del acceso

Actúas como **agente de backend**. Crea SOLO `server/src/auth/crypto.ts` y `server/test/auth-crypto.test.ts`. Usa solo `node:crypto` (sin dependencias nuevas). No leas otros archivos salvo las 10 primeras líneas de `server/test/strip.test.ts` para copiar el estilo de pruebas (`node:test`, `node:assert/strict`, imports con `.ts`).

**Si una prueba falla, corrige el código: nunca cambies la aserción.** Es código de seguridad: sigue la especificación al pie de la letra.

```ts
export async function hashPassword(password: string): Promise<string>
export async function verifyPassword(password: string, stored: string | null): Promise<boolean>
export const DUMMY_HASH: string            // un hash válido de una contraseña aleatoria, calculado al cargar el módulo
export function randomToken(): string      // 32 bytes aleatorios en base64url
export function sha256Hex(value: string): string
export function generateCode(): string     // 6 cifras con crypto.randomInt(0, 1_000_000), con ceros a la izquierda
export function hmacCode(secret: string, email: string, code: string): string   // HMAC-SHA256 en hex de `${email.toLowerCase()}:${code}`
export function safeEqualHex(a: string, b: string): boolean                       // comparación en tiempo constante; false si longitudes distintas
```

## Contraseñas (`scrypt`)
- Parámetros: `N = 32768`, `r = 8`, `p = 1`, `maxmem = 64 * 1024 * 1024`, longitud de clave 64, sal aleatoria de 16 bytes.
- Usa `crypto.scrypt` en su forma con callback envuelta en una `Promise` (no la versión síncrona).
- Formato guardado: `scrypt$32768$8$1$<sal en base64url>$<clave en base64url>`.
- `verifyPassword`: si `stored` es `null` o no tiene ese formato, **igualmente** calcula un `scrypt` contra `DUMMY_HASH` (para tardar lo mismo) y devuelve `false`. Si tiene formato, recalcula con sus parámetros y compara con `crypto.timingSafeEqual`.
- No registres contraseñas ni hashes en consola.

## Pruebas
- `hashPassword('una frase larga')` empieza por `scrypt$32768$8$1$` y dos llamadas dan resultados distintos (sal distinta).
- `verifyPassword` con la contraseña correcta → `true`; con otra → `false`; con `stored = null` → `false`; con `'basura'` → `false`.
- `randomToken()` tiene 43 caracteres de base64url y dos llamadas son distintas.
- `sha256Hex('a')` → `'ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb'`.
- `generateCode()` cumple `/^\d{6}$/` en 200 llamadas.
- `hmacCode('s', 'Ana@Ejemplo.es', '123456') === hmacCode('s', 'ana@ejemplo.es', '123456')`; cambia si cambia el secreto o el código.
- `safeEqualHex('ab', 'ab')` → `true`; `('ab', 'ac')` → `false`; `('ab', 'abc')` → `false`.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix server test 2>&1 | tail -15` y `npm --prefix server run typecheck 2>&1 | tail -10`. Repite hasta que pasen.
