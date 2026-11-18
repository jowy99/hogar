import type { Meal } from '../core/model'
import { dayLabel, TODAY } from '../state/dates'
import { useWeek } from '../state/week'
import { cx } from '../ui/cx'
import './WeekGrid.css'

export interface SlotIssue { kind: 'allergen' | 'review' | 'repeat'; text: string }

export function WeekGrid({ meals, summary, issuesFor, onOpen, onAdd }: {
  meals: Meal[]
  summary: (meal: Meal) => string
  issuesFor: (meal: Meal) => SlotIssue[]
  onOpen: (meal: Meal) => void
  onAdd: (date: string, slot: 'comida' | 'cena') => void
}) {
  const week = useWeek()
  return (
    <div className="wgrid" role="list" aria-label="Menú de la semana">
      {week.dates.map((d) => {
        const isToday = d === TODAY
        const [name, num] = dayLabel(d).split(' ')
        return (
          <section key={d} role="listitem" className={cx('wday', isToday && 'today')} aria-label={`${isToday ? 'Hoy, ' : ''}${dayLabel(d)}`}>
            <h3 className="wday-h"><span>{name.slice(0, 3)}</span><b>{num}</b></h3>
            {(['comida', 'cena'] as const).map((slot) => {
              const meal = meals.find((m) => m.date === d && m.slot === slot)
              const label = slot === 'comida' ? 'Comida' : 'Cena'
              if (!meal) return <button key={slot} type="button" className="wslot empty" onClick={() => onAdd(d, slot)} aria-label={`Añadir ${label.toLowerCase()} del ${dayLabel(d)}`}>+ {label}</button>
              const issues = issuesFor(meal)
              return (
                <button key={slot} type="button" className="wslot" onClick={() => onOpen(meal)}>
                  <small>{label}</small>
                  <b>{meal.title}</b>
                  <span className="wslot-sum">{summary(meal)}</span>
                  {issues.map((i, k) => <span key={k} className={cx('wslot-issue', i.kind === 'allergen' && 'strong')}>{i.text}</span>)}
                </button>
              )
            })}
          </section>
        )
      })}
    </div>
  )
}
