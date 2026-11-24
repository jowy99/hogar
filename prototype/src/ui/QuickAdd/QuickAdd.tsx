import { Icon } from '../Icon/Icon'
import './QuickAdd.css'

/** Acción única en el mismo sitio, para pantallas donde no se escribe (Menú, Recetas). */
export function QuickAction({ label, onClick }: { label: string; onClick: () => void }) {
  return <div className="qadd qadd-one"><button tabIndex={0} type="button" className="qadd-full" aria-label={label} onClick={onClick}><Icon name="plus" /></button></div>
}
