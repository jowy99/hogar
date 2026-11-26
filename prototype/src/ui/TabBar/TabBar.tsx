import { useCallback, type CSSProperties, type ReactNode, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent, type RefObject } from 'react'
import { NavIcon, type NavIconName } from '../Icon/NavIcon'
import { useTabMin } from './useTabMin'
import './TabBar.css'

export interface NavItem<T extends string> { id: T; label: string; icon: NavIconName }

export function TabBar<T extends string>({ items, value, onChange, center }: { items: NavItem<T>[]; value: T; onChange: (v: T) => void; center?: { label: string; icon: ReactNode; onClick: () => void } }) {
  const index = items.findIndex((it) => it.id === value)
  const { expand } = useTabMin(value, index >= 0)
  const moving = useLensMove(index)
  const nav = useRef<HTMLElement>(null)
  const lupa = useLupa(nav, value, (id) => { expand(); onChange(id as T) })
  const copia = (
    <span className="tab4-copia" aria-hidden="true">
      {items.slice(0, 2).map((it) => <span key={it.id} className="tab4-c" data-on={it.id === value || undefined}><NavIcon name={it.icon} active={it.id === value} /></span>)}
      {center && <span className="tab4-c tab4-ask"><i>{center.icon}</i></span>}
      {items.slice(2).map((it) => <span key={it.id} className="tab4-c" data-on={it.id === value || undefined}><NavIcon name={it.icon} active={it.id === value} /></span>)}
    </span>
  )
  return (
    <div className="tab4">
      <nav ref={nav} aria-label="Secciones" onFocus={(e) => { if ((e.target as HTMLElement).matches(':focus-visible')) expand() }} data-center={center ? '' : undefined} {...lupa.handlers}>
        <span className="tab4-lens" aria-hidden="true" data-off={index < 0 || undefined} data-move={(moving && !lupa.lift) || undefined} data-after={(center && index > 1) || undefined} data-lift={lupa.lift || undefined} data-drag={lupa.drag || undefined} style={{ ...({ '--i': Math.max(index, 0) } as CSSProperties), ...(lupa.style as CSSProperties) }}>
          <span className="tab4-lupa">{copia}</span>
        </span>
        {items.slice(0, 2).map((it) => (
          <button type="button" tabIndex={0} key={it.id} data-id={it.id} title={it.label} aria-current={it.id === value ? 'page' : undefined} onClick={() => { expand(); onChange(it.id) }}>
            <NavIcon name={it.icon} active={it.id === value} /><span className="vh">{it.label}</span>
          </button>
        ))}
        {center && (
          <button type="button" tabIndex={0} className="tab4-ask" title={center.label} onClick={() => { expand(); center.onClick() }}><i aria-hidden="true">{center.icon}</i><span className="vh">{center.label}</span></button>
        )}
        {items.slice(2).map((it) => (
          <button type="button" tabIndex={0} key={it.id} data-id={it.id} title={it.label} aria-current={it.id === value ? 'page' : undefined} onClick={() => { expand(); onChange(it.id) }}>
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

/**
 * Lente de Liquid Glass: al tocar la barra sale de ella y, si se arrastra, sigue al dedo; al soltar va a esa pestaña.
 * Lo que queda debajo se ve aumentado (una copia de los iconos dentro de la lente que crece con ella).
 */
function useLupa(nav: RefObject<HTMLElement | null>, value: string, ir: (id: string) => void) {
  const [st, setSt] = useState({ x: -1, lift: false, drag: false, nw: 0, nh: 0, cw: 0 })
  const g = useRef({ id: -1, x0: 0, movido: false })
  const medir = useCallback((x?: number) => {
    const el = nav.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const actual = el.querySelector<HTMLElement>('button[aria-current="page"]')
    const ar = actual?.getBoundingClientRect()
    const cx = x ?? (ar ? ar.left + ar.width / 2 - r.left : -1)
    setSt((s) => ({ ...s, x: cx, nw: r.width, nh: r.height, cw: ar?.width ?? r.width / 5 }))
  }, [nav])
  useLayoutEffect(() => {
    medir()
    const el = nav.current
    if (!el || typeof ResizeObserver === 'undefined') return
    // Durante el gesto manda el dedo: no se recoloca al cambiar de tamaño.
    const ro = new ResizeObserver(() => { if (g.current.id === -1) medir() })
    ro.observe(el)
    return () => ro.disconnect()
  }, [value, nav, medir])
  const pestanaEn = (clientX: number) => {
    const bs = Array.from(nav.current?.querySelectorAll<HTMLButtonElement>('button:not(.tab4-ask)') ?? [])
    return bs.find((b) => { const r = b.getBoundingClientRect(); return clientX >= r.left && clientX <= r.right })
  }
  const fingerX = (clientX: number) => {
    const r = nav.current!.getBoundingClientRect()
    const half = Math.min(28, r.width / 10)
    return Math.max(half, Math.min(r.width - half, clientX - r.left))
  }
  const handlers = {
    onPointerDown: (e: RPointerEvent<HTMLElement>) => {
      if (e.button !== 0 || !(e.target as HTMLElement).closest('button:not(.tab4-ask)')) return
      // Sin capturar todavía: un toque normal tiene que llegar como clic al botón.
      g.current = { id: e.pointerId, x0: e.clientX, movido: false }
      medir(fingerX(e.clientX))
      setSt((s) => ({ ...s, lift: true }))
    },
    onPointerMove: (e: RPointerEvent<HTMLElement>) => {
      if (e.pointerId !== g.current.id) return
      if (!g.current.movido && Math.abs(e.clientX - g.current.x0) > 6) {
        g.current.movido = true
        try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* sin captura, el gesto sigue */ }
      }
      if (!g.current.movido) return
      const x = fingerX(e.clientX)
      setSt((s) => ({ ...s, x, drag: true }))
    },
    onPointerUp: (e: RPointerEvent<HTMLElement>) => {
      if (e.pointerId !== g.current.id) return
      g.current.id = -1
      const destino = pestanaEn(e.clientX)
      setSt((s) => ({ ...s, lift: false, drag: false }))
      if (g.current.movido) {
        // El toque normal lo resuelve el clic; el arrastre, aquí.
        const id = destino?.dataset.id
        if (id && id !== value) ir(id)
        else medir()
        const quitarClic = (ev: Event) => { ev.stopPropagation(); ev.preventDefault() }
        nav.current?.addEventListener('click', quitarClic, { capture: true, once: true })
        window.setTimeout(() => nav.current?.removeEventListener('click', quitarClic, { capture: true }), 0)
      } else medir()
    },
    // Sin arrastre el dedo no está capturado: si sale de la barra, la lente vuelve a su sitio.
    onPointerLeave: (e: RPointerEvent<HTMLElement>) => { if (e.pointerId === g.current.id && !g.current.movido) { g.current.id = -1; setSt((s) => ({ ...s, lift: false })); medir() } },
    onPointerCancel: () => { g.current.id = -1; setSt((s) => ({ ...s, lift: false, drag: false })); medir() },
  }
  const style = st.x < 0 ? {} : { translate: `${st.x - st.cw / 2}px 0`, '--nw': `${st.nw}px`, '--nh': `${st.nh}px`, '--lx': `${st.x}px`, '--cw': `${st.cw}px` }
  return { handlers, style, lift: st.lift, drag: st.drag }
}
