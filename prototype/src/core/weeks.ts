// ═══════════════════════════════════════════
//  weeks.ts — Lógica pura de fechas (sin zona horaria)
// ═══════════════════════════════════════════

/** Día LOCAL de un `Date` → `'YYYY-MM-DD'` */
export function isoFromLocal(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Suma `n` días a un string `'YYYY-MM-DD'` usando UTC */
export function addDaysIso(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number)
  const utc = Date.UTC(y, m - 1, d + n)
  return isoFromLocal(new Date(utc))
}

/** Lunes de la semana (lun–dom) que contiene `date` */
export function mondayOf(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  const utc = Date.UTC(y, m - 1, d)
  const dayOfWeek = (new Date(utc).getUTCDay() + 6) % 7 // 0=lun
  const mondayUtc = utc - dayOfWeek * 86400000
  return isoFromLocal(new Date(mondayUtc))
}

/** Array de 7 fechas, de lunes a domingo */
export function weekDates(monday: string): string[] {
  return [0, 1, 2, 3, 4, 5, 6].map(i => addDaysIso(monday, i))
}

/** Etiqueta de rango semanal en español */
export function weekRangeLabel(monday: string): string {
  const [monY, monM, monD] = monday.split('-').map(Number)
  const sun = addDaysIso(monday, 6)
  const [sunY, sunM, sunD] = sun.split('-').map(Number)

  const meses = [
    'enero','febrero','marzo','abril','mayo','junio',
    'julio','agosto','septiembre','octubre','noviembre','diciembre',
  ]

  const monStr = monM === sunM && monY === sunY
    ? `${monD} – ${sunD} de ${meses.at(monM - 1)}`
    : monY === sunY
      ? `${monD} de ${meses.at(monM - 1)} – ${sunD} de ${meses.at(sunM - 1)}`
      : `${monD} de ${meses.at(monM - 1)} de ${monY} – ${sunD} de ${meses.at(sunM - 1)} de ${sunY}`

  return monStr
}

/** Días entre dos fechas (`b − a`) */
export function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number)
  const [by, bm, bd] = b.split('-').map(Number)
  const msPerDay = 86400000
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / msPerDay)
}

/** Copia profunda donde cada string `YYYY-MM-DD` se desplaza `days` días */
export function shiftDates<T>(value: T, days: number): T {
  const re = /^\d{4}-\d{2}-\d{2}$/
  if (typeof value === 'string' && re.test(value)) {
    return addDaysIso(value, days) as unknown as T
  }
  if (Array.isArray(value)) {
    return value.map(v => shiftDates(v, days)) as unknown as T
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {}
    for (const key of Object.keys(value)) {
      result[key] = shiftDates((value as Record<string, unknown>)[key], days)
    }
    return result as unknown as T
  }
  return value // primitivo sin match
}
