import { useSyncExternalStore } from 'react'
import { hasUpdate, onUpdateAvailable } from '../pwa'

/** true cuando el service worker tiene una versión nueva esperando. */
export function useUpdateAvailable(): boolean {
  return useSyncExternalStore((l) => onUpdateAvailable(l), hasUpdate)
}
