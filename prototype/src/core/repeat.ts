/** Formulario de «Repetir»: pasa de lo que se elige en pantalla a una rutina y al revés. Lógica pura. */
import { occurrenceDates, type Routine, type RoutineException } from './routines'

export type Every = 'none' | 'day' | 'week' | 'month'
export type Who = 'fixed' | 'rotating' | 'weekday' | 'voluntary'

export interface RepeatDraft {
  every: Every
  interval: number
  weekdays: number[]
  monthDay: number
  /** '' = sin hora. */
  time: string
  perDayTime: boolean
  times: Record<string, string>
  who: Who
  /** Orden de los turnos en `rotating`; la primera es la responsable en `fixed`. */
  people: string[]
  byWeekday: Record<string, string>
  endDate: string
}

export const WEEKDAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
export const weekdayOf = (date: string): number => (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7

export function blankRepeat(date: string, person: string): RepeatDraft {
  return { every: 'none', interval: 1, weekdays: [weekdayOf(date)], monthDay: Number(date.slice(8)), time: '', perDayTime: false, times: {}, who: 'fixed', people: person ? [person] : [], byWeekday: {}, endDate: '' }
}

export function draftFromRoutine(r: Routine): RepeatDraft {
  const times: Record<string, string> = {}
  for (const [k, v] of Object.entries(r.times ?? {})) times[k] = v ?? ''
  return {
    every: r.recurrence.every, interval: r.recurrence.interval,
    weekdays: r.recurrence.weekdays.length ? [...r.recurrence.weekdays] : [weekdayOf(r.startDate)],
    monthDay: r.recurrence.monthDay ?? Number(r.startDate.slice(8)),
    time: r.time ?? '', perDayTime: Object.keys(times).length > 0, times,
    who: r.assignment.mode, people: [...r.assignment.people], byWeekday: { ...r.assignment.byWeekday }, endDate: r.endDate ?? '',
  }
}

/** Días de la semana en los que hay turno; con «cada día» o mensual, no aplica. */
const days = (d: RepeatDraft) => (d.every === 'week' ? [...d.weekdays].sort((a, b) => a - b) : [])

export function repeatError(d: RepeatDraft, startDate: string): string | null {
  if (d.every === 'none') return null
  if (!Number.isInteger(d.interval) || d.interval < 1 || d.interval > 8) return 'Repite entre cada 1 y cada 8.'
  if (d.every === 'week' && d.weekdays.length === 0) return 'Elige al menos un día de la semana.'
  if (d.every === 'month' && !(d.monthDay >= 1 && d.monthDay <= 31)) return 'Elige un día del mes entre 1 y 31.'
  if (d.who === 'fixed' && d.people.length < 1) return 'Elige quién la hace.'
  if (d.who === 'rotating' && d.people.length < 2) return 'Para turnaros hacen falta al menos dos personas.'
  if (d.who === 'weekday' && (d.every !== 'week' || days(d).some((w) => !d.byWeekday[w]))) return 'Elige quién la hace cada día.'
  if (d.who === 'voluntary' && d.people.length < 1) return 'Elige quién puede hacerla.'
  if (d.endDate && d.endDate < startDate) return 'El final no puede ser anterior al inicio.'
  return null
}

export function buildRoutine(d: RepeatDraft, base: { title: string; durationMin: number; startDate: string }, keep?: Pick<Routine, 'window' | 'exceptions'>): Routine {
  if (d.every === 'none') throw new Error('Sin repetición no hay rutina')
  const wd = days(d)
  const byWeekday = Object.fromEntries(wd.filter((w) => d.byWeekday[w]).map((w) => [String(w), d.byWeekday[w]]))
  const people = d.who === 'weekday' ? [...new Set(Object.values(byWeekday))] : d.who === 'fixed' ? d.people.slice(0, 1) : [...new Set(d.people)]
  const times = d.every === 'week' && d.perDayTime ? Object.fromEntries(wd.map((w) => [String(w), (d.times[w] ?? d.time) || null])) : null
  return {
    title: base.title, durationMin: base.durationMin, startDate: base.startDate,
    ...(d.endDate ? { endDate: d.endDate } : {}),
    recurrence: { every: d.every, interval: d.interval, weekdays: wd, ...(d.every === 'month' ? { monthDay: d.monthDay } : {}) },
    assignment: { mode: d.who, people, ...(d.who === 'weekday' ? { byWeekday } : {}) },
    window: keep?.window ?? null,
    time: d.time || null,
    ...(times ? { times } : {}),
    ...(keep?.exceptions?.length ? { exceptions: keep.exceptions } : {}),
    active: true,
  }
}

const list = (xs: string[]) => new Intl.ListFormat('es', { type: 'conjunction' }).format(xs)

/** «Cada lunes y sábado, por turnos: Ana, Leo y Nora». */
export function describeRoutine(r: Routine, name: (id: string) => string): string {
  const n = r.recurrence.interval
  const when = r.recurrence.every === 'day' ? (n === 1 ? 'Cada día' : `Cada ${n} días`)
    : r.recurrence.every === 'week' ? `${n === 1 ? 'Cada' : `Cada ${n} semanas, el`} ${list([...r.recurrence.weekdays].sort((a, b) => a - b).map((w) => WEEKDAYS[w]))}`
    : `${n === 1 ? 'Cada mes' : `Cada ${n} meses`}, el día ${r.recurrence.monthDay ?? Number(r.startDate.slice(8))}`
  const p = r.assignment.people
  const who = r.assignment.mode === 'fixed' ? name(p[0]) : r.assignment.mode === 'rotating' ? `por turnos: ${list(p.map(name))}` : r.assignment.mode === 'weekday' ? `según el día: ${list(p.map(name))}` : 'quien pueda'
  return `${when}, ${who}`
}

/** Guarda el cambio de un solo turno; los campos que coinciden con la rutina no se repiten. */
export function withException(r: Routine, ex: RoutineException): Routine {
  const rest = (r.exceptions ?? []).filter((x) => x.date !== ex.date)
  return { ...r, exceptions: [...rest, ex].sort((a, b) => a.date.localeCompare(b.date)) }
}

/** ¿Es el primer turno? Entonces «este y los siguientes» es la rutina entera y no hace falta partirla. */
export const isFirstTurn = (r: Routine, date: string): boolean => occurrenceDates(r, r.startDate, date)[0]?.date === date
