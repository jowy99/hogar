import { useRef, type PointerEvent as RPointerEvent, type RefObject } from 'react'

/**
 * Bajar la hoja con el dedo: se arrastra desde el asa o la cabecera, se resiste al tirar hacia arriba
 * y se cierra si baja lo bastante o con un gesto rápido; si no, vuelve a su sitio con muelle.
 */
export function useSheetDrag(ref: RefObject<HTMLDivElement | null>, onClose: () => void) {
  const g = useRef({ y0: 0, t0: 0, dy: 0, activo: false, id: -1 })
  const fijar = (y: number, conTransicion: boolean) => {
    const el = ref.current
    if (!el) return
    el.style.transition = conTransicion ? 'transform .5s cubic-bezier(.32,.72,0,1)' : 'none'
    el.style.transform = y ? `translateY(${y}px)` : ''
    const fondo = el.previousElementSibling as HTMLElement | null
    if (fondo) fondo.style.opacity = y > 0 ? String(Math.max(0, 1 - y / el.offsetHeight)) : ''
  }
  const soltar = () => {
    ref.current?.style.removeProperty('transition')
    ref.current?.style.removeProperty('transform')
    ;(ref.current?.previousElementSibling as HTMLElement | null)?.style.removeProperty('opacity')
  }
  return {
    onPointerDown: (e: RPointerEvent<HTMLElement>) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest('button,input,select,textarea,a') || matchMedia('(min-width: 900px)').matches) return
      g.current = { y0: e.clientY, t0: performance.now(), dy: 0, activo: true, id: e.pointerId }
      try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* puntero ya liberado: se sigue sin captura */ }
    },
    onPointerMove: (e: RPointerEvent<HTMLElement>) => {
      const s = g.current
      if (!s.activo || e.pointerId !== s.id) return
      const d = e.clientY - s.y0
      // Hacia arriba cuesta: resistencia elástica, como al estirar una goma.
      s.dy = d >= 0 ? d : -Math.sqrt(-d) * 3
      fijar(s.dy, false)
    },
    onPointerUp: (e: RPointerEvent<HTMLElement>) => {
      const s = g.current
      if (!s.activo || e.pointerId !== s.id) return
      s.activo = false
      const el = ref.current
      const v = s.dy / Math.max(1, performance.now() - s.t0)
      if (el && s.dy > 0 && (s.dy > el.offsetHeight * 0.3 || v > 0.6)) {
        // Sale desde donde está, con su inercia, y la hoja se queda cerrada.
        el.style.transition = 'transform .28s cubic-bezier(.3,.7,.4,1)'
        el.style.transform = 'translateY(100%)'
        window.setTimeout(() => { soltar(); onClose() }, 260)
        return
      }
      fijar(0, true)
      window.setTimeout(soltar, 520)
    },
    onPointerCancel: () => { g.current.activo = false; fijar(0, true); window.setTimeout(soltar, 520) },
  }
}
