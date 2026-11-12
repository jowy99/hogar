import { cx } from '../cx'
import './UpdatePill.css'

/** Aviso flotante de vidrio, como los de iOS, para una versión nueva de la app. */
export function UpdatePill({ visible, pending, onUpdate }: { visible: boolean; pending: number; onUpdate: () => void }) {
  return (
    <div className={cx('glass update-pill', visible && 'show')} role="status" aria-live="polite" hidden={!visible}>
      <span>
        <strong>Nueva versión disponible</strong>
        {pending > 0 && <span className="sub">{pending === 1 ? 'Tu cambio sin enviar se conserva' : `Tus ${pending} cambios sin enviar se conservan`}</span>}
      </span>
      <button type="button" tabIndex={0} className="update-btn" onClick={onUpdate}>Actualizar</button>
    </div>
  )
}
