/** Límite de intentos del acceso — ventana deslizante en memoria. */

export interface Limiter {
  /** Registra un intento y dice si se permite. Si no, cuántos segundos faltan. */
  hit(key: string): { allowed: true } | { allowed: false; retryAfterSec: number }
  /** Olvida la clave (p. ej. tras una entrada correcta). */
  reset(key: string): void
}

export function createLimiter(opts: { max: number; windowMs: number; now?: () => number }): Limiter {
  const { max, windowMs, now: nowFn } = opts
  const clock = nowFn ?? (() => Date.now())
  // Map<key, timestamp[]>
  const store = new Map<string, number[]>()
  let hitsSinceLastCleanup = 0

  function cleanup(): void {
    const now = clock()
    const cutoff = now - windowMs
    for (const [key, times] of store) {
      // Filtra las marcas dentro de la ventana
      const kept = times.filter((t) => t > cutoff)
      if (kept.length === 0) {
        store.delete(key)
      } else {
        store.set(key, kept)
      }
    }
  }

  return {
    hit(key: string): { allowed: true } | { allowed: false; retryAfterSec: number } {
      const now = clock()
      const cutoff = now - windowMs

      // Obtén o crea el array de marcas
      let times = store.get(key)
      if (!times) {
        times = []
      }

      // Descarta marcas fuera de la ventana
      times = times.filter((t) => t > cutoff)

      if (times.length >= max) {
        // No se añade; se devuelve el tiempo restante
        const oldest = times[0]
        const retryMs = oldest + windowMs - now
        const retrySec = Math.max(1, Math.ceil(retryMs / 1000))
        store.set(key, times)
        return { allowed: false, retryAfterSec: retrySec }
      }

      // Se añade la marca y se permite
      times.push(now)
      store.set(key, times)

      // Limpieza cada 1000 llamadas
      hitsSinceLastCleanup++
      if (hitsSinceLastCleanup >= 1000) {
        cleanup()
        hitsSinceLastCleanup = 0
      }

      return { allowed: true }
    },

    reset(key: string): void {
      store.delete(key)
    },
  }
}

export const LIMITS = {
  loginPerEmail: { max: 5, windowMs: 15 * 60 * 1000 } as const,
  loginPerIp: { max: 20, windowMs: 15 * 60 * 1000 } as const,
  codePerEmail: { max: 3, windowMs: 10 * 60 * 1000 } as const,
} as const
