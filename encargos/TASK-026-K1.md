# TASK-026 (K1) · Servidor: generar el archivo .ics
FILES: server/src/calendar/ics.ts server/test/calendar-ics.test.ts
E2E:
CHECK: server
COMMIT: feat(calendario): generador de archivos .ics
PATCH:
PRE:

Dos archivos nuevos. Sin git, documentos ni otros archivos. No puedes ejecutar las pruebas del servidor: las pasa el lanzador y te devuelve los fallos. Si una prueba falla, corrige el código, nunca la aserción. Criterios `backend-engineer`: función pura, sin dependencias.

1. `server/src/calendar/ics.ts`, exacto:
```ts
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
```
2. `server/test/calendar-ics.test.ts` con `node:test` y `node:assert/strict`, importando de `'../src/calendar/ics.ts'`. Una prueba por caso, con valores exactos:
   a. Un evento `{ id: 'a1', title: 'Dentista', date: '2026-11-25', start: '17:30', end: '18:15', version: 3 }` con `now` `new Date('2026-11-24T10:00:00.000Z')` contiene `UID:a1@organizador-del-hogar`, `DTSTAMP:20261124T100000Z`, `SEQUENCE:2`, `DTSTART;TZID=Europe/Madrid:20261125T173000` y `DTEND;TZID=Europe/Madrid:20261125T181500`.
   b. Todas las líneas acaban en `\r\n` (quitando `\r\n` no queda ningún `\n` ni `\r`), empieza por `BEGIN:VCALENDAR` y acaba en `END:VCALENDAR\r\n`.
   c. Título `'Pan; leche, y \\ café\nEND:VEVENT'`: contiene `SUMMARY:Pan\; leche\\, y \\\\ café\\nEND:VEVENT` (literal en el texto) y solo hay una línea que sea exactamente `END:VEVENT`.
   d. Título de 200 eñes: ninguna línea física pasa de 75 octetos y, al quitar `\r\n ` (con el espacio), vuelve a aparecer `SUMMARY:` seguido de las 200 eñes.
   e. Evento de `23:30` a `00:30` del `2026-12-31`: `DTEND` es `20270101T003000`.
   f. Sin eventos: hay `VTIMEZONE` y ningún `VEVENT`.

Pistas tras el primer intento (corrigen el encargo, no las pruebas pedidas):
- En `escapeText`, el punto y coma se sustituye por `'\\;'` (dos barras en el código). El encargo tenía una y por eso no se escapaba.
- Prueba b, mal escrita: `'BEGIN:VCALENDAR'+CRLF` mide 17 caracteres y hay que quitar TODOS los CRLF. Debe ser: `assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'))`, `assert.ok(ics.endsWith('END:VCALENDAR\r\n'))` y `assert.equal(/[\r\n]/.test(ics.replaceAll('\r\n', '')), false)`.

Tu respuesta final es un mensaje de 3 líneas (no lo escribas en ningún archivo) y la última debe ser exactamente:
ESTADO: HECHO
