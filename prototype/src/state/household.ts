/** Hogar activo de este dispositivo cuando hay servidor real (CON-07). Sin servidor, la demo usa «Hogar Ana». */

export type ActiveHousehold = { id: string; name: string; role: 'admin' | 'adult' | 'minor' }

export const HOUSEHOLD_KEY = 'hogar'

export function readActiveHousehold(): ActiveHousehold | null {
  try {
    const raw = globalThis.localStorage.getItem(HOUSEHOLD_KEY)
    if (!raw) return null
    const h = JSON.parse(raw) as Partial<ActiveHousehold>
    if (typeof h.id !== 'string' || typeof h.name !== 'string' || !['admin', 'adult', 'minor'].includes(String(h.role))) return null
    return h as ActiveHousehold
  } catch {
    return null
  }
}

export function saveActiveHousehold(h: ActiveHousehold): void {
  try { globalThis.localStorage.setItem(HOUSEHOLD_KEY, JSON.stringify(h)) } catch { /* sin almacenamiento */ }
}

export function clearActiveHousehold(): void {
  try { globalThis.localStorage.removeItem(HOUSEHOLD_KEY) } catch { /* sin almacenamiento */ }
}

/** Nombre de la base local de una cuenta y un hogar. */
export const localDbName = (accountId: string, householdId: string) => `organizador-${accountId}-${householdId}`

/** Borra las bases locales de una cuenta (al cerrar sesión en un dispositivo que puede ser compartido). */
export async function deleteLocalData(accountId: string): Promise<void> {
  const prefix = `organizador-${accountId}-`
  try {
    const dbs = (await indexedDB.databases?.()) ?? []
    await Promise.all(dbs.filter((d) => d.name?.startsWith(prefix)).map((d) => new Promise<void>((resolve) => {
      const req = indexedDB.deleteDatabase(d.name as string)
      req.onsuccess = req.onerror = req.onblocked = () => resolve()
    })))
  } catch {
    // Navegador sin indexedDB.databases(): la base del hogar activo se borra desde store.
  }
}
