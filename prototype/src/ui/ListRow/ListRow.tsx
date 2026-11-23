import { useRef, useState, type ReactNode } from 'react'
import { Icon, type IconName } from '../Icon/Icon'
import { cx } from '../cx'
import { ContextMenu } from '../ContextMenu/ContextMenu'
import './ListRow.css'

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
  /** Arrastrar con ratón: `tipo:id` (ver ui/drag/useDragZone). */
  drag?: string
  /** Destino ordenable: clave y tipos que admite. */
  drop?: string
  accept?: string
  /** Casilla cuadrada de 28 px en vez de círculo de 44 px. */
  squareCheck?: boolean
}

export function ListRow({ title, subtitle, leading, trailing, checked, onCheck, swipeActions, menuItems, onClick, link, drag, drop, accept, squareCheck }: ListRowProps) {
  const rowRef = useRef<HTMLDivElement>(null)
  const [dx, setDx] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [pressed, setPressed] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const g = useRef({ x0: 0, y0: 0, base: 0, active: false, moved: false, noSwipe: false, timer: 0 })
  const maxOpen = -84 * (swipeActions?.length ?? 0)
  // Con casilla, el foco va a la casilla (sin controles anidados); la fila solo es enfocable si no la tiene.
  const focusableRow = !onCheck && !!(onClick || menuItems?.length)

  const cancelPress = () => { window.clearTimeout(g.current.timer); setPressed(false) }
  const openMenu = () => { cancelPress(); g.current.active = false; setDragging(false); if (menuItems?.length) setMenuOpen(true) }

  const onPointerDown = (e: React.PointerEvent) => {
    // Con ratón, arrastrar mueve la fila de sitio; deslizar y mantener pulsado son gestos táctiles.
    const mouseDrag = e.pointerType === 'mouse' && !!drag
    if (e.button !== 0 || (e.target as HTMLElement).closest('.circle')) return
    g.current = { ...g.current, x0: e.clientX, y0: e.clientY, base: dx, active: true, moved: false }
    g.current.noSwipe = mouseDrag
    setPressed(true)
    if (menuItems?.length && !mouseDrag) g.current.timer = window.setTimeout(openMenu, 480)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const s = g.current
    if (!s.active) return
    const mx = e.clientX - s.x0
    if (Math.abs(mx) > 6 || Math.abs(e.clientY - s.y0) > 6) { s.moved = true; cancelPress() }
    if (s.noSwipe || !swipeActions?.length || Math.abs(mx) < 6) return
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
      tabIndex={focusableRow ? 0 : undefined}
      role={focusableRow && onClick ? 'button' : undefined}
    >
      {onCheck && <CheckCircle checked={!!checked} onChange={onCheck} label={typeof title === 'string' ? title : 'tarea'} square={squareCheck} />}
      {leading}
      <span
        className={cx('t', !!onCheck && !!onClick && 't-open')}
        {...(onCheck && onClick ? {
          role: 'button', tabIndex: 0,
          onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); onClick() } },
        } : {})}
      >{title}{subtitle && <span className="sub">{subtitle}</span>}</span>
      {trailing}
      {link && <Icon name="chev" className="chev" />}
    </div>
  )

  return (
    <div ref={rowRef} data-drag={drag} data-drop={drop} data-accept={accept} data-sort={drop ? '' : undefined} className={cx('row', onCheck && 'task', checked && 'done', dx < 0 && 'sw', link && 'link')}>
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

export function CheckCircle({ checked, onChange, label, square }: { checked: boolean; onChange: (c: boolean) => void; label: string; square?: boolean }) {
  return (
    // tabIndex explícito: Safari omite los botones al tabular salvo que lo tengan.
    <button type="button" className={cx('circle', square && 'circle-square')} tabIndex={0} aria-pressed={checked} aria-label={`Marcar ${label} como hecho`} onClick={() => onChange(!checked)}>
      <Icon name="check" />
    </button>
  )
}

export function Avatar({ initial, name }: { initial: string; name: string }) {
  return <span className="av" role="img" aria-label={`Responsable: ${name}`}>{initial}</span>
}
