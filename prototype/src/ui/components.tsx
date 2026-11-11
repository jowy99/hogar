import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Icon, type IconName } from './Icon'

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')

/* ---------- Cabecera con título grande ---------- */
export function LargeTitleHeader({ eyebrow, title, subtitle, actions }: { eyebrow?: string; title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return (
    <>
      <div className={cx('ios-top', scrolled && 'scrolled')}>
        <div className="ios-nav"><span /><span className="ctitle" aria-hidden="true">{title}</span><span className="acts">{actions}</span></div>
      </div>
      <header className="large">
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h2>{title}</h2>
        {subtitle && <span className="sub">{subtitle}</span>}
      </header>
    </>
  )
}

export function IconButton({ icon, label, onClick, accent }: { icon: IconName; label: string; onClick: () => void; accent?: boolean }) {
  return (
    <button type="button" className={cx('icon-btn', accent && 'accent')} aria-label={label} onClick={onClick}>
      <Icon name={icon} />
    </button>
  )
}

/* ---------- Control segmentado ---------- */
export function SegmentedControl<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="segctl" role="group" aria-label={label}>
      {options.map((o) => (
        <button type="button" key={o.value} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  )
}

/* ---------- Sección agrupada ---------- */
export function GroupedSection({ header, today, children }: { header?: string; today?: boolean; children: ReactNode }) {
  return (
    <section>
      {header && <h3 className={cx('ghead', today && 'today')}>{header}</h3>}
      <div className="group">{children}</div>
    </section>
  )
}

export function EmptyState({ text, action }: { text: string; action?: ReactNode }) {
  return <div className="empty"><p>{text}</p>{action}</div>
}

/* ---------- Fila de lista con deslizar y menú contextual ---------- */
export interface SwipeAction { label: string; tone: 'ok' | 'del'; onSelect: () => void }
export interface MenuItem { label: string; icon: IconName; danger?: boolean; onSelect: () => void }

interface ListRowProps {
  title: ReactNode
  subtitle?: ReactNode
  leading?: ReactNode
  trailing?: ReactNode
  checked?: boolean
  onCheck?: (checked: boolean) => void
  swipeActions?: SwipeAction[]
  menuItems?: MenuItem[]
  onClick?: () => void
  link?: boolean
}

export function ListRow({ title, subtitle, leading, trailing, checked, onCheck, swipeActions, menuItems, onClick, link }: ListRowProps) {
  const rowRef = useRef<HTMLDivElement>(null)
  const [dx, setDx] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [pressed, setPressed] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const g = useRef({ x0: 0, y0: 0, base: 0, active: false, moved: false, timer: 0 })
  const maxOpen = -84 * (swipeActions?.length ?? 0)

  const cancelPress = () => { window.clearTimeout(g.current.timer); setPressed(false) }
  const openMenu = () => { cancelPress(); g.current.active = false; setDragging(false); if (menuItems?.length) setMenuOpen(true) }

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('.circle')) return
    g.current = { ...g.current, x0: e.clientX, y0: e.clientY, base: dx, active: true, moved: false }
    setPressed(true)
    if (menuItems?.length) g.current.timer = window.setTimeout(openMenu, 480)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const s = g.current
    if (!s.active) return
    const mx = e.clientX - s.x0
    if (Math.abs(mx) > 6 || Math.abs(e.clientY - s.y0) > 6) { s.moved = true; cancelPress() }
    if (!swipeActions?.length || Math.abs(mx) < 6) return
    if (!dragging) { setDragging(true); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) }
    setDx(Math.max(maxOpen, Math.min(0, s.base + mx)))
  }
  const onPointerUp = () => {
    const s = g.current
    cancelPress()
    if (!s.active) return
    s.active = false
    setDragging(false)
    if (s.moved) setDx((d) => (d < -60 ? maxOpen : 0))
    else if (dx !== 0) setDx(0)
    else onClick?.()
  }

  const front = (
    <div
      className={cx('front', pressed && 'pressed')}
      style={dx || dragging ? { transform: `translateX(${dx}px)`, transition: dragging ? 'none' : undefined } : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onContextMenu={(e) => { if (menuItems?.length) { e.preventDefault(); openMenu() } }}
      onKeyDown={(e) => { if (onClick && (e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); onClick() } if (menuItems?.length && (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10'))) { e.preventDefault(); openMenu() } }}
      tabIndex={onClick || menuItems?.length ? 0 : undefined}
      role={onClick ? 'button' : undefined}
    >
      {onCheck && <CheckCircle checked={!!checked} onChange={onCheck} label={typeof title === 'string' ? title : 'tarea'} />}
      {leading}
      <span className="t">{title}{subtitle && <span className="sub">{subtitle}</span>}</span>
      {trailing}
      {link && <Icon name="chev" className="chev" />}
    </div>
  )

  return (
    <div ref={rowRef} className={cx('row', onCheck && 'task', checked && 'done', dx < 0 && 'sw', link && 'link')}>
      {swipeActions?.length ? (
        <div className="back" aria-hidden="true">
          {swipeActions.map((a) => (
            <button type="button" key={a.label} tabIndex={-1} className={a.tone === 'ok' ? 'sw-ok' : 'sw-del'} onClick={() => { setDx(0); a.onSelect() }}>{a.label}</button>
          ))}
        </div>
      ) : null}
      {front}
      {menuOpen && menuItems && rowRef.current && (
        <ContextMenu anchor={rowRef.current} items={menuItems} onClose={() => setMenuOpen(false)} />
      )}
    </div>
  )
}

export function CheckCircle({ checked, onChange, label }: { checked: boolean; onChange: (c: boolean) => void; label: string }) {
  return (
    <button type="button" className="circle" aria-pressed={checked} aria-label={`Marcar ${label} como hecho`} onClick={() => onChange(!checked)}>
      <Icon name="check" />
    </button>
  )
}

export function Avatar({ initial, name }: { initial: string; name: string }) {
  return <span className="av" role="img" aria-label={`Responsable: ${name}`}>{initial}</span>
}

/* ---------- Menú contextual ---------- */
function ContextMenu({ anchor, items, onClose }: { anchor: HTMLElement; items: MenuItem[]; onClose: () => void }) {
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
      <div className="ctx-menu" role="menu" ref={menuRef} style={{ left, top }}>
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

/* ---------- Tarjetas ---------- */
export function MealCard({ title, meta, photoUrl, pending, onClick }: { title: string; meta: string; photoUrl?: string; pending?: boolean; onClick?: () => void }) {
  return (
    <button type="button" className="group meal4" onClick={onClick}>
      <div className="photo">{photoUrl && <img src={photoUrl} alt="" />}</div>
      <div className="mbody">
        <span className="mt">{title}</span>
        <span className="sub">{meta}{pending && <span role="img" aria-label=", foto pendiente de enviar"><Icon name="cloud" className="tiny" /></span>}</span>
      </div>
    </button>
  )
}

export function EventRow({ title, subtitle }: { title: string; subtitle: string }) {
  return <ListRow title={title} subtitle={subtitle} leading={<span className="evbar" aria-hidden="true" />} />
}

/* ---------- Navegación ---------- */
export interface NavItem<T extends string> { id: T; label: string; icon: IconName }

export function TabBar<T extends string>({ items, value, onChange }: { items: NavItem<T>[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="tab4">
      <nav aria-label="Secciones">
        {items.map((it) => (
          <button type="button" key={it.id} aria-current={it.id === value ? 'page' : undefined} onClick={() => onChange(it.id)}>
            <Icon name={it.icon} />{it.label}
          </button>
        ))}
      </nav>
    </div>
  )
}

export function Sidebar<T extends string>({ title, items, value, onChange, footer }: { title: string; items: NavItem<T>[]; value: T; onChange: (v: T) => void; footer?: ReactNode }) {
  return (
    <aside className="side">
      <p className="sh">{title}</p>
      <nav aria-label="Secciones">
        {items.map((it) => (
          <button type="button" key={it.id} className="sitem" aria-current={it.id === value ? 'page' : undefined} onClick={() => onChange(it.id)}>
            <Icon name={it.icon} />{it.label}
          </button>
        ))}
      </nav>
      {footer && <div className="side-sync" role="status">{footer}</div>}
    </aside>
  )
}

/* ---------- Hoja modal ---------- */
export function Sheet({ open, title, onCancel, onConfirm, confirmLabel = 'Guardar', children }: { open: boolean; title: string; onCancel: () => void; onConfirm?: () => void; confirmLabel?: string; children: ReactNode }) {
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const t = window.setTimeout(() => ref.current?.querySelector<HTMLElement>('input,select,textarea,button')?.focus({ preventScroll: true }), 350)
    document.documentElement.classList.add('sheet-open')
    return () => { window.clearTimeout(t); document.documentElement.classList.remove('sheet-open'); prev?.focus?.({ preventScroll: true }) }
  }, [open])
  return createPortal(
    <>
      <div className={cx('sheet-bg', open && 'open')} onClick={onCancel} />
      <div ref={ref} className={cx('sheet', open && 'open')} role="dialog" aria-modal="true" aria-labelledby={id} inert={!open} onKeyDown={(e) => e.key === 'Escape' && onCancel()}>
        <div className="grab" aria-hidden="true" />
        <div className="sheet-h">
          <IconButton icon="close" label="Cancelar" onClick={onCancel} />
          <h3 id={id}>{title}</h3>
          {onConfirm ? <IconButton icon="check" label={confirmLabel} onClick={onConfirm} accent /> : <span />}
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </>,
    document.body,
  )
}

export function FormRow({ label, hiddenLabel, children }: { label: string; hiddenLabel?: boolean; children: ReactNode }) {
  return <label className="frow"><span className={hiddenLabel ? 'vh' : undefined}>{label}</span>{children}</label>
}

export function Banner({ tone = 'info', children, actions }: { tone?: 'info' | 'warn'; children: ReactNode; actions?: ReactNode }) {
  return <div className={cx('banner', tone)} role="status"><div>{children}</div>{actions && <div className="banner-actions">{actions}</div>}</div>
}

export function TextButton({ children, onClick, danger }: { children: ReactNode; onClick: () => void; danger?: boolean }) {
  return <button type="button" className={cx('tbtn', danger && 'danger')} onClick={onClick}>{children}</button>
}
