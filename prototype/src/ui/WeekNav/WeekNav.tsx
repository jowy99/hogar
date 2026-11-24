import { useWeek, prevWeek, nextWeek, thisWeek } from '../../state/week'
import { Icon } from '../Icon/Icon'
import './WeekNav.css'

export function WeekNav() {
  const week = useWeek()

  return (
    <nav className="wnav" aria-label="Cambiar de semana">
      <span className="wnav-label" aria-live="polite">{week.label}</span>
      {!week.isCurrent && <button type="button" tabIndex={0} className="wnav-today" aria-label="Ir a hoy" onClick={thisWeek}>Hoy</button>}
      <span className="wnav-pair">
        <button type="button" tabIndex={0} className="wnav-btn" onClick={prevWeek} aria-label="Semana anterior"><Icon name="chev" className="flip" /></button>
        <button type="button" tabIndex={0} className="wnav-btn" onClick={nextWeek} aria-label="Semana siguiente"><Icon name="chev" /></button>
      </span>
    </nav>
  )
}
