import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react'
import { NavIcon, type NavIconName } from '../Icon/NavIcon'
import { useTabMin } from './useTabMin'
import './TabBar.css'

export interface NavItem<T extends string> { id: T; label: string; icon: NavIconName }

export function TabBar<T extends string>({ items, value, onChange, center }: { items: NavItem<T>[]; value: T; onChange: (v: T) => void; center?: { label: string; icon: ReactNode; onClick: () => void } }) {
  const index = items.findIndex((it) => it.id === value)
  const { expand } = useTabMin(value, index >= 0)
  const moving = useLensMove(index)
  return (
    <div className="tab4">
      <nav aria-label="Secciones" onFocus={(e) => { if ((e.target as HTMLElement).matches(':focus-visible')) expand() }} data-center={center ? '' : undefined}>
        <span className="tab4-lens" aria-hidden="true" data-off={index < 0 || undefined} data-move={moving || undefined} data-after={(center && index > 1) || undefined} style={{ '--i': Math.max(index, 0) } as CSSProperties} />
        {items.slice(0, 2).map((it) => (
          <button type="button" tabIndex={0} key={it.id} title={it.label} aria-current={it.id === value ? 'page' : undefined} onClick={() => { expand(); onChange(it.id) }}>
            <NavIcon name={it.icon} active={it.id === value} /><span className="vh">{it.label}</span>
          </button>
        ))}
        {center && (
          <button type="button" tabIndex={0} className="tab4-ask" title={center.label} onClick={() => { expand(); center.onClick() }}><i aria-hidden="true">{center.icon}</i><span className="vh">{center.label}</span></button>
        )}
        {items.slice(2).map((it) => (
          <button type="button" tabIndex={0} key={it.id} title={it.label} aria-current={it.id === value ? 'page' : undefined} onClick={() => { expand(); onChange(it.id) }}>
            <NavIcon name={it.icon} active={it.id === value} /><span className="vh">{it.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}

/** Marca la lente mientras cambia de pestaña, para que se estire durante el viaje. */
function useLensMove(index: number): boolean {
  const prev = useRef(index)
  const [moving, setMoving] = useState(false)
  useEffect(() => {
    if (prev.current === index) return
    const salto = prev.current >= 0 && index >= 0
    prev.current = index
    if (!salto) return
    setMoving(false)
    const a = requestAnimationFrame(() => setMoving(true))
    const t = window.setTimeout(() => setMoving(false), 550)
    return () => { cancelAnimationFrame(a); window.clearTimeout(t) }
  }, [index])
  return moving
}
