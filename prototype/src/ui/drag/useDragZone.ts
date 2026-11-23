import { useEffect, useRef, useState, type RefCallback } from 'react'
import './drag.css'

/**
 * Arrastrar con ratón o lápiz dentro de una zona. En táctil solo arrastran los asideros (`data-handle`): el resto del gesto es
 * desplazar, deslizar la fila o mantener pulsado, y mezclarlos se siente mal; ahí la alternativa es «Mover a…» en el menú.
 *
 * - Elemento: `data-drag="tipo:id"`. Destino: `data-drop="clave"` y `data-accept="tipo otro"`.
 * - Destino ordenable: `data-sort` (soltar antes o después según la mitad).
 * Escape cancela. Quien lo usa debe ofrecer la misma acción sin arrastrar (WCAG 2.5.7).
 */
export interface DropInfo { type: string; id: string; target: string; before: boolean }

const SLOP = 6
const EDGE = 64

export function useDragZone<T extends HTMLElement>(onDrop: (d: DropInfo) => void, enabled = true): RefCallback<T> {
  // El nodo va en estado: la zona puede montarse después (p. ej. al cambiar de vista).
  const [zone, setZone] = useState<T | null>(null)
  const handler = useRef(onDrop)
  useEffect(() => { handler.current = onDrop })

  useEffect(() => {
    if (!zone || !enabled) return
    let item: HTMLElement | null = null
    let ghost: HTMLElement | null = null
    let over: HTMLElement | null = null
    let start = { x: 0, y: 0, dx: 0, dy: 0 }
    let last = { x: 0, y: 0 }
    let raf = 0

    const clearOver = () => { over?.removeAttribute('data-over'); over = null }
    const end = () => {
      cancelAnimationFrame(raf)
      ghost?.remove(); ghost = null
      item?.classList.remove('dragging'); item = null
      clearOver()
      document.documentElement.classList.remove('is-dragging')
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', end)
      window.removeEventListener('keydown', key, true)
    }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end() } }

    const locate = () => {
      const el = document.elementFromPoint(last.x, last.y)
      const type = item!.dataset.drag!.split(':')[0]
      const t = el?.closest<HTMLElement>('[data-drop]') ?? null
      const ok = t && zone.contains(t) && t !== item && (t.dataset.accept ?? '').split(' ').includes(type)
      if (over && over !== t) clearOver()
      if (!ok) { clearOver(); return }
      over = t
      const r = t.getBoundingClientRect()
      t.dataset.over = 'sort' in t.dataset ? (last.y < r.top + r.height / 2 ? 'before' : 'after') : 'in'
    }
    const tick = () => {
      // Cerca del borde de la ventana, la página avanza sola.
      const down = last.y - (window.innerHeight - EDGE), upBy = EDGE - last.y
      if (down > 0) window.scrollBy(0, Math.min(18, down / 3))
      else if (upBy > 0) window.scrollBy(0, -Math.min(18, upBy / 3))
      locate()
      raf = requestAnimationFrame(tick)
    }
    const move = (e: PointerEvent) => {
      last = { x: e.clientX, y: e.clientY }
      if (!item) return
      if (!ghost) {
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < SLOP) return
        const r = item.getBoundingClientRect()
        start.dx = start.x - r.left; start.dy = start.y - r.top
        ghost = item.cloneNode(true) as HTMLElement
        ghost.removeAttribute('id'); ghost.removeAttribute('data-drag'); ghost.setAttribute('aria-hidden', 'true'); ghost.inert = true
        ghost.classList.add('drag-ghost')
        ghost.style.width = `${r.width}px`
        // Dentro de la zona, para que herede los tokens del bloque (estilo Mosaico).
        item.parentElement!.append(ghost)
        item.classList.add('dragging')
        document.documentElement.classList.add('is-dragging')
        getSelection()?.removeAllRanges()
        raf = requestAnimationFrame(tick)
      }
      e.preventDefault()
      ghost.style.transform = `translate(${e.clientX - start.dx}px,${e.clientY - start.dy}px) rotate(1.2deg)`
    }
    const up = () => {
      const dragged = !!ghost
      if (dragged && item && over) {
        const [type, ...id] = item.dataset.drag!.split(':')
        handler.current({ type, id: id.join(':'), target: over.dataset.drop!, before: over.dataset.over === 'before' })
      }
      end()
      if (dragged) {
        // Soltar no debe contar como un clic en el elemento.
        const stop = (c: Event) => { c.stopPropagation(); c.preventDefault() }
        window.addEventListener('click', stop, { capture: true, once: true })
        setTimeout(() => window.removeEventListener('click', stop, true), 0)
      }
    }
    const downOn = (e: PointerEvent) => {
      const t = e.target as HTMLElement
      if (e.button !== 0 || t.closest('input,select,textarea,.circle,[data-nodrag]')) return
      const handle = t.closest('[data-handle]')
      if (e.pointerType === 'touch' && !handle) return
      const found = t.closest<HTMLElement>('[data-drag]')
      if (!found || !zone.contains(found)) return
      if (found.hasAttribute('data-handle-only') && !handle) return
      if (handle) e.preventDefault()
      item = found
      start = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 }
      last = { x: e.clientX, y: e.clientY }
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
      window.addEventListener('pointercancel', end)
      window.addEventListener('keydown', key, true)
    }
    const noNative = (e: Event) => e.preventDefault()
    zone.addEventListener('pointerdown', downOn)
    zone.addEventListener('dragstart', noNative)
    return () => { end(); zone.removeEventListener('pointerdown', downOn); zone.removeEventListener('dragstart', noNative) }
  }, [zone, enabled])

  return setZone
}

/** Mueve `id` antes o después de `target`. Devuelve la misma lista si no cambia nada. */
export function moveInList<T>(list: T[], keyOf: (t: T) => string, id: string, target: string, before: boolean): T[] {
  const item = list.find((x) => keyOf(x) === id)
  if (!item || id === target) return list
  const rest = list.filter((x) => keyOf(x) !== id)
  const at = rest.findIndex((x) => keyOf(x) === target)
  if (at < 0) return list
  const next = [...rest.slice(0, before ? at : at + 1), item, ...rest.slice(before ? at : at + 1)]
  return next.every((x, i) => x === list[i]) ? list : next
}

/** Posición entre dos vecinos sin renumerar la lista; null = sin vecino por ese lado. */
export function positionBetween(prev: number | null, next: number | null): number {
  if (prev === null && next === null) return 1024
  if (prev === null) return next! - 1024
  if (next === null) return prev + 1024
  return (prev + next) / 2
}
