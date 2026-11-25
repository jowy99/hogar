import { registerSW } from 'virtual:pwa-register'

export interface StorageInfo {
  persistent: boolean
  usage: number
  quota: number
}

type Listener = (needRefresh: boolean) => void

let needRefresh = false
const listeners = new Set<Listener>()
let updateSW: ((reload?: boolean) => Promise<void>) | undefined

/** Registra el service worker. La cola vive en IndexedDB, así que actualizar no la borra. */
export function initPwa(): void {
  updateSW = registerSW({
    onNeedRefresh() {
      needRefresh = true
      for (const fn of listeners) fn(true)
    },
    onRegisterError(error: unknown) {
      console.error('Error registrando el service worker', error)
    },
  })
  void requestPersistence()
}

export function hasUpdate(): boolean {
  return needRefresh
}

export function onUpdateAvailable(fn: Listener): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export async function updateNow(): Promise<void> {
  await updateSW?.(true)
}

async function requestPersistence(): Promise<boolean> {
  if (!navigator.storage?.persist) return false
  try {
    if (await navigator.storage.persisted()) return true
    return await navigator.storage.persist()
  } catch {
    return false
  }
}

/** Estado actual del almacenamiento: si es persistente, cuánto se usa y la cuota. */
export async function storageInfo(): Promise<StorageInfo> {
  const info: StorageInfo = { persistent: false, usage: 0, quota: 0 }
  if (!navigator.storage) return info
  try {
    info.persistent = (await navigator.storage.persisted?.()) ?? false
    const { usage, quota } = await navigator.storage.estimate()
    info.usage = usage ?? 0
    info.quota = quota ?? 0
  } catch {
    // Algunos navegadores no exponen la estimación
  }
  return info
}

const [version = '', build = '', builtAt = ''] = (document.querySelector('meta[name="app-version"]')?.getAttribute('content') ?? '').split('|')
/** Versión instalada: la lleva el propio documento, así cambia con cada publicación. */
export const APP_VERSION = { version, build, builtAt }
