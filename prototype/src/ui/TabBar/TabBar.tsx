import { type CSSProperties } from 'react'
import { Icon, type IconName } from '../Icon/Icon'
import { useTabMin } from './useTabMin'
import './TabBar.css'

export interface NavItem<T extends string> { id: T; label: string; icon: IconName }

export function TabBar<T extends string>({ items, value, onChange, resetKey }: { items: NavItem<T>[]; value: T; onChange: (v: T) => void; resetKey?: string }) {
  const index = items.findIndex((it) => it.id === value)
  const { min, expand } = useTabMin(resetKey ?? (value as string))
  return (
    <div className="tab4">
      <nav aria-label="Secciones" onFocus={(e) => { if ((e.target as HTMLElement).matches(':focus-visible')) expand() }}>
        <span className="tab4-lens" aria-hidden="true" data-off={index < 0 || undefined} style={{ '--i': Math.max(index, 0) } as CSSProperties} />
        {items.map((it) => (
          <button type="button" tabIndex={0} key={it.id} aria-current={it.id === value ? 'page' : undefined} aria-expanded={it.id === value && min ? false : undefined} onClick={() => { if (min && it.id === value) { expand(); return } expand(); onChange(it.id) }}>
            <Icon name={it.icon} /><span>{it.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
