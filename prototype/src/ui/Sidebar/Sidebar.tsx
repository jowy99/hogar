import { type CSSProperties, type ReactNode, type RefObject, useLayoutEffect, useRef, useState } from 'react'
import { NavIcon } from '../Icon/NavIcon'
import { type NavItem } from '../TabBar/TabBar'
import './Sidebar.css'

export function Sidebar<T extends string>({ title, items, value, onChange, footer }: { title: ReactNode; items: NavItem<T>[]; value: T; onChange: (v: T) => void; footer?: ReactNode }) {
  const nav = useRef<HTMLElement>(null)
  const lente = useLente(nav, value)
  return (
    <aside className="side">
      <p className="sh">{title}</p>
      <nav ref={nav} aria-label="Secciones">
        <span className="side-lens" aria-hidden="true" data-off={!lente.visible || undefined} data-move={lente.moving || undefined} style={{ '--y': `${lente.y}px`, '--h': `${lente.h}px` } as CSSProperties} />
        {items.map((it) => (
          <button type="button" tabIndex={0} key={it.id} className="sitem" style={{ '--c': `var(--c-${it.id})` } as CSSProperties} aria-current={it.id === value ? 'page' : undefined} onClick={() => onChange(it.id)}>
            <NavIcon name={it.icon} />{it.label}
          </button>
        ))}
      </nav>
      {footer && <div className="side-foot">{footer}</div>}
    </aside>
  )
}

/** Cápsula de vidrio que viaja hasta la sección actual y se estira durante el viaje. */
function useLente(nav: RefObject<HTMLElement | null>, value: string) {
  const [lente, setLente] = useState({ y: 0, h: 0, visible: false, moving: false })
  const prev = useRef<string | null>(null)
  useLayoutEffect(() => {
    const actual = nav.current?.querySelector<HTMLElement>('.sitem[aria-current="page"]')
    const salta = prev.current !== null && prev.current !== value
    prev.current = value
    if (!actual) { setLente((l) => ({ ...l, visible: false })); return }
    setLente({ y: actual.offsetTop, h: actual.offsetHeight, visible: true, moving: salta })
    if (!salta) return
    const t = window.setTimeout(() => setLente((l) => ({ ...l, moving: false })), 550)
    return () => window.clearTimeout(t)
  }, [nav, value])
  // Oculta en móvil, o recién cargada sin letras, mide cero: se vuelve a medir al cambiar de tamaño, en el siguiente fotograma y al cargar las fuentes.
  useLayoutEffect(() => {
    const el = nav.current
    if (!el) return
    const medir = () => {
      const actual = el.querySelector<HTMLElement>('.sitem[aria-current="page"]')
      if (actual && actual.offsetHeight) setLente((l) => (l.y === actual.offsetTop && l.h === actual.offsetHeight && l.visible ? l : { ...l, y: actual.offsetTop, h: actual.offsetHeight, visible: true }))
    }
    let vivo = true
    const raf = requestAnimationFrame(medir)
    void document.fonts?.ready.then(() => { if (vivo) medir() })
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir)
    ro?.observe(el)
    el.querySelectorAll('.sitem').forEach((b) => ro?.observe(b))
    return () => { vivo = false; cancelAnimationFrame(raf); ro?.disconnect() }
  }, [nav])
  return lente
}
