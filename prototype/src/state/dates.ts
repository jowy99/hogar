/** El prototipo vive en la semana ficticia del 9 al 15 de noviembre de 2026; «hoy» es el miércoles 11. */
export const TODAY = '2026-11-11'
export const WEEK = ['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14', '2026-11-15']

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
