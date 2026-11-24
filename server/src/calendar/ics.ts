/** Calendario .ics (RFC 5545) a partir de los eventos que una persona puede ver (CON-09). */
export interface FeedEvent { id: string; title: string; date: string; start: string; end: string; version: number }

const TZ = 'Europe/Madrid'
const VTIMEZONE = [
  'BEGIN:VTIMEZONE', `TZID:${TZ}`,
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
  'END:VTIMEZONE',
]

/** Escapa texto y quita caracteres de control: un título no puede inyectar líneas. */
export const escapeText = (s: string): string =>
  s.replace(/\r\n|\r|\n/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')

/** Parte la línea cada 75 octetos sin cortar caracteres. */
export function foldLine(line: string): string {
  const out: string[] = []
  let current = '', bytes = 0, limit = 75
  for (const ch of line) {
    const n = Buffer.byteLength(ch, 'utf8')
    if (bytes + n > limit) { out.push(current); current = ''; bytes = 0; limit = 74 }
    current += ch
    bytes += n
  }
  out.push(current)
  return out.join('\r\n ')
}

const local = (date: string, time: string) => `${date.replace(/-/g, '')}T${time.replace(':', '')}00`
const nextDay = (date: string) => {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

export function buildIcs(name: string, events: FeedEvent[], now: Date): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Organizador del hogar//ES', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${escapeText(name)}`, `X-WR-TIMEZONE:${TZ}`, 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H', ...VTIMEZONE]
  for (const e of events) {
    // Si acaba antes de empezar, termina al día siguiente.
    const endDate = e.end < e.start ? nextDay(e.date) : e.date
    lines.push('BEGIN:VEVENT', `UID:${e.id}@organizador-del-hogar`, `DTSTAMP:${stamp(now)}`, `SEQUENCE:${Math.max(0, e.version - 1)}`, `DTSTART;TZID=${TZ}:${local(e.date, e.start)}`, `DTEND;TZID=${TZ}:${local(endDate, e.end)}`, `SUMMARY:${escapeText(e.title)}`, 'END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.map(foldLine).join('\r\n') + '\r\n'
}
