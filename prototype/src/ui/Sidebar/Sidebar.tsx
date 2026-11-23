import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Icon } from '../Icon/Icon'
import { type NavItem } from '../TabBar/TabBar'
import './Sidebar.css'

export function Sidebar<T extends string>({ title, items, value, onChange, footer }: { title: ReactNode; items: NavItem<T>[]; value: T; onChange: (v: T) => void; footer?: ReactNode }) {
  // En escritorio la barra queda fija arriba; al desplazar, la marca se retira para no pisar el contenido.
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return (
    <aside className="side" data-scrolled={scrolled || undefined}>
      <p className="sh">{title}</p>
      <nav aria-label="Secciones">
        {items.map((it) => (
          <button type="button" tabIndex={0} key={it.id} className="sitem" style={{ '--c': `var(--c-${it.id})` } as CSSProperties} aria-current={it.id === value ? 'page' : undefined} onClick={() => onChange(it.id)}>
            <Icon name={it.icon} />{it.label}
          </button>
        ))}
      </nav>
      {footer && <div className="side-foot">{footer}</div>}
    </aside>
  )
}
