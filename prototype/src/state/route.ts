import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { navDirection } from '../core/navDirection'

let hash = location.hash
const listeners = new Set<() => void>()
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l) }

/** Dirección actual (#seccion/detalle). Solo cambia dentro de la transición, para que la foto de salida sea la de antes. */
export const useRoute = () => useSyncExternalStore(subscribe, () => hash)

type DocVT = Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } }

function apply(next: string) {
  hash = next
  flushSync(() => { for (const l of listeners) l() })
}

/** Escucha los cambios de dirección y los anima como iOS: entrar empuja, volver retira, cambiar de sección funde. */
export function startRouteTransitions(): () => void {
  const on = (e: HashChangeEvent) => {
    const next = location.hash
    const dir = navDirection(hash, next)
    const doc = document as DocVT
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
    // El navegador ya animó (gesto de volver de Safari): no repetirlo.
    const yaAnimado = (e as HashChangeEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition === true
    if (dir === 'none' || quieto || yaAnimado || !doc.startViewTransition || document.visibilityState !== 'visible') { apply(next); return }
    document.documentElement.dataset.nav = dir
    doc.startViewTransition(() => apply(next)).finished.finally(() => { delete document.documentElement.dataset.nav })
  }
  window.addEventListener('hashchange', on)
  return () => window.removeEventListener('hashchange', on)
}
