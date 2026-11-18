import { type CSSProperties, type ReactNode } from 'react'
import { Icon } from '../Icon/Icon'
import { type NavItem } from '../TabBar/TabBar'
import './Sidebar.css'

export function Sidebar<T extends string>({ title, items, value, onChange, footer }: { title: ReactNode; items: NavItem<T>[]; value: T; onChange: (v: T) => void; footer?: ReactNode }) {
  return (
    <aside className="side">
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
