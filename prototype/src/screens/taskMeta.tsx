import type { ReactNode } from 'react'
import { dueLabel, TODAY } from '../state/dates'

/** Línea de detalle de una tarea o turno. Si está atrasada, el día y la hora van en rojo (como Recordatorios). */
export function metaLine(date: string, done: boolean, showDate: boolean | undefined, time: string | null | undefined, rest: (string | number | false | null | undefined)[]): ReactNode {
  const head = [showDate && dueLabel(date, done), time].filter(Boolean).join(' · ')
  const tail = rest.filter(Boolean).join(' · ')
  if (!showDate || done || date >= TODAY) return [head, tail].filter(Boolean).join(' · ')
  return <><span className="danger-text">{head}</span>{tail && ` · ${tail}`}</>
}
