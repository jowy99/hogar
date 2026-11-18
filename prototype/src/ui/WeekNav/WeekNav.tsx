import { useWeek, prevWeek, nextWeek, thisWeek } from '../../state/week'
import { Icon } from '../Icon/Icon'
import './WeekNav.css'

export function WeekNav() {
  const week = useWeek()

  return (
    <nav className="wnav" aria-label="Cambiar de semana">
      <button type="button" className="wnav-btn" onClick={prevWeek} aria-label="Semana anterior"><Icon name="chev" className="flip" /></button>
      <span className="wnav-label" aria-live="polite">{week.label}</span>
      <button type="button" className="wnav-btn" onClick={nextWeek} aria-label="Semana siguiente"><Icon name="chev" /></button>
      {!week.isCurrent && <button type="button" className="wnav-today" onClick={thisWeek}>Esta semana</button>}
    </nav>
  )
}
