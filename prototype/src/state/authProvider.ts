import { createMockAuth, clearSession, type AuthProvider } from './auth'
import { createHttpAuth } from './authHttp'

const SYNC_URL = import.meta.env.VITE_SYNC_URL

/** Con servidor (VITE_SYNC_URL), el acceso real de CON-06; sin él, el simulado de la demo. */
export function defaultAuthProvider(): AuthProvider {
  return SYNC_URL ? createHttpAuth({ baseUrl: SYNC_URL }) : createMockAuth()
}

/** Cierra la sesión en el servidor (si lo hay) y en este dispositivo. Sin red, se cierra igualmente aquí. */
export async function signOut(): Promise<void> {
  if (SYNC_URL) {
    try {
      await fetch(`${SYNC_URL.replace(/\/+$/, '')}/auth/logout`, { method: 'POST', credentials: 'include' })
    } catch {
      // sin red: la cookie caducará sola
    }
  }
  clearSession()
}
