import { Icon } from '../Icon/Icon'
import { cx } from '../cx'
import './HeaderButton.css'

/**
 * Acción de texto de la cabecera (en lugar de botones flotantes).
 * `hidden` completa el nombre accesible sin alargar el texto visible: el nombre siempre
 * contiene lo que se ve (WCAG 2.5.3), p. ej. «Añadir» + « artículo».
 */
export function HeaderButton({ label, hidden, onClick, back, strong, add }: { label: string; hidden?: { before?: string; after?: string }; onClick: () => void; back?: boolean; strong?: boolean; /** Crear: en móvil vive en la barra y en las listas. */ add?: boolean }) {
  return (
    <button type="button" tabIndex={0} className={cx('hbtn', back && 'back', (strong || add) && 'strong', add && 'add')} onClick={onClick}>
      {back && <Icon name="chev" className="hbtn-chev" />}
      {hidden?.before && <span className="vh">{hidden.before} </span>}
      {back ? <span className="vh">{label}</span> : label}
      {hidden?.after && <span className="vh"> {hidden.after}</span>}
    </button>
  )
}
