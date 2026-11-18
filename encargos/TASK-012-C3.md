# TASK-012 (C3) · La app usa el acceso real cuando hay servidor

Actúas como **agente de frontend**. Cambios pequeños y exactos. Crea `prototype/src/state/authProvider.ts` y toca solo las líneas indicadas de `prototype/src/screens/AuthScreen.tsx`, `prototype/src/screens/AjustesScreen.tsx` y `prototype/src/App.tsx`. Usa Grep para encontrar cada línea; no leas los archivos enteros.

## 1. `prototype/src/state/authProvider.ts` (nuevo)
```ts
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
```

## 2. `AuthScreen.tsx`
- La línea `const auth = useMemo(() => provider ?? createMockAuth(), [provider])` pasa a `const auth = useMemo(() => provider ?? defaultAuthProvider(), [provider])`.
- Importa `defaultAuthProvider` de `'../state/authProvider'` y quita `createMockAuth` del import de `'../state/auth'` si deja de usarse.

## 3. `AjustesScreen.tsx`
- En la fila «Cerrar sesión», `onClick={() => { clearSession(); location.reload() }}` pasa a `onClick={() => { void signOut().then(() => location.reload()) }}`.
- Importa `signOut` de `'../state/authProvider'` y quita `clearSession` del import si deja de usarse.

## 4. `App.tsx`
Justo después del último `useEffect` existente (antes de `const needsLogin`), añade:
```tsx
useEffect(() => {
  const caducada = () => { clearSession(); location.reload() }
  globalThis.addEventListener('sesion-caducada', caducada)
  return () => globalThis.removeEventListener('sesion-caducada', caducada)
}, [])
```
Importa `clearSession` de `'./state/auth'` (junto a `readSession`, que ya se importa de ahí).

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run build 2>&1 | tail -20`, `npm --prefix prototype run lint 2>&1 | tail -10`, `npm --prefix prototype test 2>&1 | tail -10` y `npm --prefix prototype run e2e -- --project=chromium --reporter=line 2>&1 | tail -20`. **No relajes pruebas.**
