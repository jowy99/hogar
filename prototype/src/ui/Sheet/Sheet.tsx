import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cx } from '../cx'
import { Icon } from '../Icon/Icon'
import './Sheet.css'
import { useSheetDrag } from './useSheetDrag'

export function Sheet({ open, title, onCancel, onConfirm, confirmLabel = 'Guardar', children }: { open: boolean; title: string; onCancel: () => void; onConfirm?: () => void; confirmLabel?: string; children: ReactNode }) {
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  // Cerrada no deja su contenido en la página: dos hojas iguales repetirían identificadores. Espera a la animación de cierre.
  const [lingering, setLingering] = useState(false)
  useEffect(() => {
    if (open) { setLingering(true); return }
    const t = window.setTimeout(() => setLingering(false), 500)
    return () => window.clearTimeout(t)
  }, [open])
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const t = window.setTimeout(() => (ref.current?.querySelector<HTMLElement>('.sheet-body :is(input,select,textarea):not([data-late])') ?? ref.current?.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true }), 350)
    document.documentElement.classList.add('sheet-open')
    const root = document.getElementById('root')
    root?.setAttribute('inert', '')
    return () => {
      window.clearTimeout(t)
      // Con otra hoja aún abierta, el fondo sigue bloqueado.
      if (!document.querySelector('.sheet.open')) {
        document.documentElement.classList.remove('sheet-open')
        root?.removeAttribute('inert')
      }
      prev?.focus?.({ preventScroll: true })
    }
  }, [open])
  const drag = useSheetDrag(ref, onCancel)
  const [first, ...rest] = confirmLabel.split(' ')
  const confirm = first === 'Guardar' && rest.length > 0 ? { label: first, hidden: { after: rest.join(' ') } } : { label: confirmLabel }
  return createPortal(
    <>
      <div className={cx('sheet-bg', open && 'open')} onClick={onCancel} />
      <div ref={ref} className={cx('sheet', open && 'open')} role="dialog" aria-modal="true" aria-labelledby={id} inert={!open} onKeyDown={(e) => e.key === 'Escape' && onCancel()}>
        <div className="sheet-arrastre" {...drag}>
        <div className="grab" aria-hidden="true" />
        <div className="sheet-h">
          <h3 id={id}>{title}</h3>
          <button type="button" className="sh-close" aria-label="Cancelar" onClick={onCancel} tabIndex={0}>
            <Icon name="close" />
          </button>
        </div>
        </div>
        <div className="sheet-body">{(open || lingering) && children}</div>
        {onConfirm && (
          <div className="sheet-footer">
            <button type="button" className="sheet-btn" onClick={onConfirm} tabIndex={0}>
              {confirm.label}
              {confirm.hidden && <span className="vh"> {confirm.hidden.after}</span>}
            </button>
          </div>
        )}
      </div>
    </>,
    document.body,
  )
}

export function FormRow({ label, hiddenLabel, children }: { label: string; hiddenLabel?: boolean; children: ReactNode }) {
  return <label className="frow"><span className={hiddenLabel ? 'vh' : undefined}>{label}</span>{children}</label>
}
