import { Icon, type IconName } from '../Icon/Icon'
import './TabBar.css'

export interface NavItem<T extends string> { id: T; label: string; icon: IconName }

export function TabBar<T extends string>({ items, value, onChange }: { items: NavItem<T>[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="tab4">
      <nav aria-label="Secciones">
        {items.map((it) => (
          <button type="button" tabIndex={0} key={it.id} aria-current={it.id === value ? 'page' : undefined} onClick={() => onChange(it.id)}>
            <Icon name={it.icon} /><span>{it.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
