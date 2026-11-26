import { useLayoutEffect, useRef, type RefObject } from 'react'

const MUELLE = 'linear(0,.009,.035 2.1%,.141 4.4%,.723 12.9%,.938 16.7%,1.017 19.4%,1.06 22.5%,1.066 24.5%,1.033 32%,.994 41.5%,.998 60%,1)'

/**
 * Listas que se recolocan: tras cada render, los hijos que cambian de sitio dentro del contenedor
 * se deslizan desde donde estaban y los nuevos aparecen; nada salta. Respeta «reducir movimiento».
 */
export function useFlip<T extends HTMLElement>(ref: RefObject<T | null>) {
  const antes = useRef(new WeakMap<Element, number>())
  const montado = useRef(false)
  useLayoutEffect(() => {
    const caja = ref.current
    if (!caja) return
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
    const base = caja.getBoundingClientRect().top
    const nuevos = new WeakMap<Element, number>()
    for (const hijo of Array.from(caja.children)) {
      const y = hijo.getBoundingClientRect().top - base
      nuevos.set(hijo, y)
      if (quieto || !montado.current || !(hijo instanceof HTMLElement) || typeof hijo.animate !== 'function') continue
      const previo = antes.current.get(hijo)
      if (previo === undefined) hijo.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.32,.72,0,1)' })
      else if (Math.abs(previo - y) > 1) hijo.animate([{ transform: `translateY(${previo - y}px)` }, { transform: 'none' }], { duration: 520, easing: MUELLE })
    }
    antes.current = nuevos
    montado.current = true
  })
}
