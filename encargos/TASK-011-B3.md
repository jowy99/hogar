# TASK-011 (B3) · Límite de intentos del acceso

Actúas como **agente de backend**. Crea SOLO `server/src/auth/rateLimit.ts` y `server/test/auth-ratelimit.test.ts`. Sin dependencias. No leas otros archivos salvo las 10 primeras líneas de `server/test/strip.test.ts` (estilo de pruebas).

**Si una prueba falla, corrige el código: nunca cambies la aserción.**

Ventana deslizante en memoria (un solo proceso; suficiente para la beta).

```ts
export interface Limiter {
  /** Registra un intento y dice si se permite. Si no, cuántos segundos faltan. */
  hit(key: string): { allowed: true } | { allowed: false; retryAfterSec: number }
  /** Olvida la clave (p. ej. tras una entrada correcta). */
  reset(key: string): void
}
export function createLimiter(opts: { max: number; windowMs: number; now?: () => number }): Limiter
export const LIMITS: { loginPerEmail: { max: 5; windowMs: number }; loginPerIp: { max: 20; windowMs: number }; codePerEmail: { max: 3; windowMs: number } }
```
- `LIMITS`: `loginPerEmail` 5 en 15 minutos; `loginPerIp` 20 en 15 minutos; `codePerEmail` 3 en 10 minutos.
- `hit`: guarda las marcas de tiempo de la clave dentro de la ventana (descarta las viejas); si ya hay `max` dentro, **no** añade la nueva y devuelve `allowed: false` con `retryAfterSec = ceil((marcaMásVieja + windowMs - now) / 1000)`, mínimo 1. Si no, añade y permite.
- Limpieza: cada 1000 llamadas a `hit`, borra las claves sin marcas dentro de la ventana (para que la memoria no crezca sin fin).
- Las claves son texto libre; quien llama las forma (`'email:ana@ejemplo.es'`, `'ip:1.2.3.4'`).

## Pruebas (con `now` simulado)
- `max: 3, windowMs: 1000`: tres `hit` permitidos, el cuarto no, con `retryAfterSec` 1.
- Avanzar 1001 ms → vuelve a permitir.
- Ventana deslizante: intentos en t=0, 400, 800; en t=1001 se permite uno (el de t=0 caducó) y en t=1002 no.
- `reset` deja empezar de cero.
- Claves distintas no se afectan.
- `LIMITS.loginPerEmail.windowMs === 15 * 60 * 1000`.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix server test 2>&1 | tail -15` y `npm --prefix server run typecheck 2>&1 | tail -10`.
