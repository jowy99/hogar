import { useEffect, useState, type CSSProperties } from 'react'
import { Icon, type IconName } from '../Icon/Icon'
import { cx } from '../cx'
import './TabBar.css'

export interface NavItem<T extends string> { id: T; label: string; icon: IconName }

/** Se compacta al desplazar hacia abajo y vuelve al subir, como la barra de pestañas de iOS 26. */
function useMinimizeOnScroll(): boolean {
  const [mini, setMini] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    const on = () => {
      const y = window.scrollY
      if (Math.abs(y - last) < 8) return
      setMini(y > last && y > 80)
      last = y
    }
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return mini
}

export function TabBar<T extends string>({ items, value, onChange }: { items: NavItem<T>[]; value: T; onChange: (v: T) => void }) {
  const mini = useMinimizeOnScroll()
  const index = Math.max(0, items.findIndex((it) => it.id === value))
  return (
    <div className={cx('tab4', mini && 'mini')}>
      <nav className="glass" aria-label="Secciones" style={{ '--n': items.length, '--i': index } as CSSProperties}>
        <span className="lens" aria-hidden="true" />
        {items.map((it) => (
          <button type="button" tabIndex={0} key={it.id} aria-current={it.id === value ? 'page' : undefined} onClick={() => onChange(it.id)}>
            <Icon name={it.icon} /><span>{it.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
