import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cx } from '../cx'
import { HeaderButton } from '../HeaderButton/HeaderButton'
import './Sheet.css'

export function Sheet({ open, title, onCancel, onConfirm, confirmLabel = 'Guardar', children }: { open: boolean; title: string; onCancel: () => void; onConfirm?: () => void; confirmLabel?: string; children: ReactNode }) {
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const t = window.setTimeout(() => (ref.current?.querySelector<HTMLElement>('.sheet-body :is(input,select,textarea)') ?? ref.current?.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true }), 350)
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
  const [first, ...rest] = confirmLabel.split(' ')
  const confirm = first === 'Guardar' && rest.length > 0 ? { label: first, hidden: { after: rest.join(' ') } } : { label: confirmLabel }
  return createPortal(
    <>
      <div className={cx('sheet-bg', open && 'open')} onClick={onCancel} />
      <div ref={ref} className={cx('sheet', open && 'open')} role="dialog" aria-modal="true" aria-labelledby={id} inert={!open} onKeyDown={(e) => e.key === 'Escape' && onCancel()}>
        <div className="grab" aria-hidden="true" />
        <div className="sheet-h">
          <HeaderButton label="Cancelar" onClick={onCancel} />
          <h3 id={id}>{title}</h3>
          {onConfirm ? <HeaderButton label={confirm.label} hidden={confirm.hidden} onClick={onConfirm} strong /> : <span />}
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
