import { useSyncExternalStore } from 'react'
import { createHouseholdApi, type Notice } from './householdApi'
import { HOUSEHOLD } from './store'

/** Avisos de la cuenta (CON-08): quién pide entrar o ha entrado. Solo con hogar real. */
const EVERY = 60_000
const api = createHouseholdApi({ baseUrl: import.meta.env.VITE_SYNC_URL ?? '' })
let notices: Notice[] = []
let started = false
const listeners = new Set<() => void>()
const set = (n: Notice[]) => { notices = n; listeners.forEach((l) => l()) }

export const useNotices = (): Notice[] => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => notices)

export async function refreshNotices(): Promise<void> {
  if (!HOUSEHOLD.real || !navigator.onLine) return
  const r = await api.notices()
  if (r.ok) set(r.data)
}

export async function markNoticesRead(): Promise<void> {
  const r = await api.readNotices()
  if (r.ok) set(notices.map((n) => ({ ...n, read: true })))
}

/** Empieza a pedir avisos; llamarla más veces no hace nada. */
export function startNotices(): void {
  if (started || !HOUSEHOLD.real) return
  started = true
  void refreshNotices()
  window.setInterval(() => { if (document.visibilityState === 'visible') void refreshNotices() }, EVERY)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void refreshNotices() })
}
