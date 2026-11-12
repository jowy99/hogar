import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../Icon/Icon'
import { cx } from '../cx'
import { type MenuItem } from '../ListRow/ListRow'
import './ContextMenu.css'

export function ContextMenu({ anchor, items, onClose }: { anchor: HTMLElement; items: MenuItem[]; onClose: () => void }) {
  const cardRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const r = anchor.getBoundingClientRect()
  const h = items.length * 45
  const below = r.bottom + 10
  const top = below + h < window.innerHeight - 20 ? below : Math.max(12, r.top - h - 10)
  const left = Math.max(12, Math.min(r.left, window.innerWidth - 262))

  useEffect(() => {
    const clone = anchor.cloneNode(true) as HTMLElement
    clone.classList.remove('sw')
    clone.querySelector('.back')?.remove()
    clone.querySelectorAll('button,[tabindex]').forEach((n) => n.setAttribute('tabindex', '-1'))
    clone.querySelector('.front')?.classList.remove('pressed')
    cardRef.current?.replaceChildren(clone)
    const prev = document.activeElement as HTMLElement | null
    menuRef.current?.querySelector('button')?.focus({ preventScroll: true })
    return () => prev?.focus?.({ preventScroll: true })
  }, [anchor])

  const onKey = (e: React.KeyboardEvent) => {
    const btns = [...(menuRef.current?.querySelectorAll('button') ?? [])]
    const i = btns.indexOf(document.activeElement as HTMLButtonElement)
    if (e.key === 'Escape') onClose()
    if (e.key === 'ArrowDown') { e.preventDefault(); btns[(i + 1) % btns.length]?.focus() }
    if (e.key === 'ArrowUp') { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length]?.focus() }
  }

  return createPortal(
    <div className="ctx open" onKeyDown={onKey}>
      <div className="ctx-bg" onClick={onClose} />
      <div className="ctx-card" ref={cardRef} aria-hidden="true" style={{ left: r.left, top: r.top, width: r.width }} />
      <div className="glass ctx-menu" role="menu" ref={menuRef} style={{ left, top }}>
        {items.map((it, i) => (
          <button type="button" role="menuitem" key={it.label} className={cx(it.danger && 'danger', it.danger && i > 0 && 'sep')} onClick={() => { onClose(); it.onSelect() }}>
            {it.label}<Icon name={it.icon} />
          </button>
        ))}
      </div>
    </div>,
    document.body,
  )
}
