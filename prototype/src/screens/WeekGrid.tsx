import type { CSSProperties } from 'react'
import type { Meal } from '../core/model'
import { dayLabel, TODAY } from '../state/dates'
import { useWeek } from '../state/week'
import { cx } from '../ui/cx'
import { useDragZone } from '../ui/drag/useDragZone'
import './WeekGrid.css'

export interface SlotIssue { kind: 'allergen' | 'review' | 'repeat'; text: string }

export function WeekGrid({ meals, summary, issuesFor, onOpen, onAdd, onMove, colorOf }: {
  meals: Meal[]
  summary: (meal: Meal) => string
  issuesFor: (meal: Meal) => SlotIssue[]
  onOpen: (meal: Meal) => void
  onAdd: (date: string, slot: 'comida' | 'cena') => void
  onMove: (mealId: string, date: string, slot: 'comida' | 'cena') => void
  colorOf: (meal: Meal) => string | undefined
}) {
  const week = useWeek()
  const zone = useDragZone<HTMLDivElement>(({ id, target }) => {
    const [date, slot] = target.split('|')
    onMove(id, date, slot as 'comida' | 'cena')
  })
  return (
    <div ref={zone} className="wgrid" role="list" aria-label="Menú de la semana">
      {week.dates.map((d) => {
        const isToday = d === TODAY
        const [name, num] = dayLabel(d).split(' ')
        return (
          <section key={d} role="listitem" className={cx('wday', isToday && 'today')} aria-label={`${isToday ? 'Hoy, ' : ''}${dayLabel(d)}`}>
            <h3 className="wday-h"><span>{name.slice(0, 3)}</span><b>{num}</b></h3>
            {(['comida', 'cena'] as const).map((slot) => {
              const meal = meals.find((m) => m.date === d && m.slot === slot)
              const label = slot === 'comida' ? 'Comida' : 'Cena'
              if (!meal) return <button tabIndex={0} key={slot} type="button" className="wslot empty" onClick={() => onAdd(d, slot)} data-drop={`${d}|${slot}`} data-accept="meal" aria-label={`Añadir ${label.toLowerCase()} del ${dayLabel(d)}`}>+ {label}</button>
              const issues = issuesFor(meal)
              return (
                <button tabIndex={0} key={slot} type="button" className="wslot" style={{ '--rc': colorOf(meal) } as CSSProperties} onClick={() => onOpen(meal)} data-drag={`meal:${meal.id}`} data-drop={`${d}|${slot}`} data-accept="meal">
                  <small>{label}</small>
                  <b>{meal.title}</b>
                  <span className="wslot-sum">{summary(meal)}</span>
                  {issues.map((i, k) => <span key={k} className={cx('issue', `issue-${i.kind}`)}>{i.text}</span>)}
                </button>
              )
            })}
          </section>
        )
      })}
    </div>
  )
}
