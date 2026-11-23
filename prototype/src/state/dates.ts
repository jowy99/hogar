import { isoFromLocal, mondayOf, weekDates } from '../core/weeks'

/** Hoy en la zona del dispositivo. `VITE_FAKE_TODAY` lo fija (pruebas y demostraciones). */
export const TODAY: string = import.meta.env.VITE_FAKE_TODAY ?? isoFromLocal(new Date())
/** Semana actual (de lunes a domingo). Las pantallas que cambian de semana usan `useWeek()` de './week'. */
export const WEEK: string[] = weekDates(mondayOf(TODAY))

const parse = (d: string) => new Date(`${d}T12:00:00`)
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-ES', o).format(parse(d))
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** «Miércoles, 11 de noviembre» */
export const longDate = (d: string) => cap(fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }))
/** «Miércoles 11» */
export const dayLabel = (d: string) => cap(fmt(d, { weekday: 'long', day: 'numeric' })).replace(',', '')
/** «Mié 11 nov» */
export const shortDate = (d: string) => cap(fmt(d, { weekday: 'short', day: 'numeric', month: 'short' })).replace(/[.,]/g, '')

export function addDays(d: string, n: number): string {
  const x = parse(d)
  x.setDate(x.getDate() + n)
  return x.toISOString().slice(0, 10)
}

/** Día de una tarea respecto a hoy: «Hoy», «Mañana», «Atrasada · Vie 20 nov» o «Jue 26 nov». */
export function dueLabel(d: string, done = false): string {
  if (d === TODAY) return 'Hoy'
  if (d === addDays(TODAY, 1)) return 'Mañana'
  return d < TODAY && !done ? `Atrasada · ${shortDate(d)}` : shortDate(d)
}
