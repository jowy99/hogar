import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { buildIcs, escapeText, foldLine } from '../src/calendar/ics.ts';
import type { FeedEvent } from '../src/calendar/ics.ts';

/* ------------------------------------------------------------------ */
/*  a. Un evento con valores exactos                                   */
/* ------------------------------------------------------------------ */

test('buildIcs — evento único genera campos correctos', () => {
  const events: FeedEvent[] = [
    { id: 'a1', title: 'Dentista', date: '2026-11-25', start: '17:30', end: '18:15', version: 3 },
  ];
  const now = new Date('2026-11-24T10:00:00.000Z');
  const ics = buildIcs('Mi calendario', events, now);

  assert.ok(ics.includes('UID:a1@organizador-del-hogar'));
  assert.ok(ics.includes('DTSTAMP:20261124T100000Z'));
  assert.ok(ics.includes('SEQUENCE:2'));
  assert.ok(ics.includes('DTSTART;TZID=Europe/Madrid:20261125T173000'));
  assert.ok(ics.includes('DTEND;TZID=Europe/Madrid:20261125T181500'));
});

/* ------------------------------------------------------------------ */
/*  b. Todas las líneas terminan en \r\n                               */
/* ------------------------------------------------------------------ */

test('buildIcs — todas las líneas acaban en \\r\\n', () => {
  const events: FeedEvent[] = [
    { id: 'x1', title: 'Lectura', date: '2026-12-01', start: '09:00', end: '10:00', version: 1 },
  ];
  const now = new Date('2026-11-24T10:00:00.000Z');
  const ics = buildIcs('Cal', events, now);

  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  assert.equal(/[\r\n]/.test(ics.replaceAll('\r\n', '')), false);
});

/* ------------------------------------------------------------------ */
/*  c. Título con caracteres especiales (escape)                       */
/* ------------------------------------------------------------------ */

test('buildIcs — escape de ; , \ \n en el título', () => {
  // El título es: Pan; leche, y \ café\nEND:VEVENT (una barra invertida)
  const title = 'Pan; leche, y \\ café\nEND:VEVENT';
  const events: FeedEvent[] = [
    { id: 'e1', title, date: '2026-11-25', start: '08:00', end: '09:00', version: 1 },
  ];
  const now = new Date('2026-11-24T10:00:00.000Z');
  const ics = buildIcs('Cal', events, now);

  // escapeText: ;→\; ,→\, \→\\ \n→\\n
  // SUMMARY resultante: Pan\; leche\, y \\ café\nEND:VEVENT
  assert.ok(ics.includes('SUMMARY:Pan\\; leche\\, y \\\\ café\\nEND:VEVENT'));

  // Solo hay una línea que sea exactamente END:VEVENT (la de cierre del evento)
  const lines = ics.split('\r\n');
  const endEventLines = lines.filter(l => l === 'END:VEVENT');
  assert.equal(endEventLines.length, 1);
});

/* ------------------------------------------------------------------ */
/*  d. Título de 200 eñes (line folding)                               */
/* ------------------------------------------------------------------ */

test('buildIcs — línea de 200 eñes se rompe a 75 octetos', () => {
  const title = 'ñ'.repeat(200);
  const events: FeedEvent[] = [
    { id: 'f1', title, date: '2026-11-25', start: '12:00', end: '13:00', version: 1 },
  ];
  const now = new Date('2026-11-24T10:00:00.000Z');
  const ics = buildIcs('Cal', events, now);

  const lines = ics.split('\r\n');

  // Ninguna línea física supera 75 octetos
  for (const line of lines) {
    assert.ok(
      Buffer.byteLength(line, 'utf8') <= 75,
      `Línea de ${Buffer.byteLength(line, 'utf8')} octetos supera 75: ${line.slice(0, 40)}...`,
    );
  }

  // Al quitar \r\n , las 200 eñes están presentes justo después de SUMMARY:
  const flat = ics.replace(/\r\n /g, '');
  assert.ok(flat.includes('SUMMARY:' + 'ñ'.repeat(200)));
});

/* ------------------------------------------------------------------ */
/*  e. Evento de 23:30 a 00:30 cruza medianoche                        */
/* ------------------------------------------------------------------ */

test('buildIcs — evento nocturno termina al día siguiente', () => {
  const events: FeedEvent[] = [
    { id: 'n1', title: 'Cine', date: '2026-12-31', start: '23:30', end: '00:30', version: 1 },
  ];
  const now = new Date('2026-11-24T10:00:00.000Z');
  const ics = buildIcs('Cal', events, now);

  assert.ok(ics.includes('DTEND;TZID=Europe/Madrid:20270101T003000'));
});

/* ------------------------------------------------------------------ */
/*  f. Sin eventos                                                     */
/* ------------------------------------------------------------------ */

test('buildIcs — sin eventos tiene VTIMEZONE y ningún VEVENT', () => {
  const events: FeedEvent[] = [];
  const now = new Date('2026-11-24T10:00:00.000Z');
  const ics = buildIcs('Cal', events, now);

  assert.ok(ics.includes('BEGIN:VTIMEZONE'));
  assert.ok(ics.includes('END:VTIMEZONE'));
  assert.equal(ics.includes('BEGIN:VEVENT'), false);
  assert.equal(ics.includes('END:VEVENT'), false);
});

/* ------------------------------------------------------------------ */
/*  escapeText — casos aislados                                        */
/* ------------------------------------------------------------------ */

test('escapeText — reemplaza ; , \ y quita saltos de línea', () => {
  assert.equal(escapeText('a;b,c\\d\ne'), 'a\\;b\\,c\\\\d\\ne');
});

test('escapeText — quita caracteres de control NUL', () => {
  assert.equal(escapeText('a\0b'), 'ab');
});

/* ------------------------------------------------------------------ */
/*  foldLine — casos aislados                                          */
/* ------------------------------------------------------------------ */

test('foldLine — línea corta no se parte', () => {
  assert.equal(foldLine('Hola mundo'), 'Hola mundo');
});

test('foldLine — línea larga se parte a 75 octetos', () => {
  const long = 'a'.repeat(80);
  const result = foldLine(long);
  const parts = result.split('\r\n ');
  assert.ok(parts.length > 1, 'Debe partir en al menos dos partes');
  for (const part of parts) {
    assert.ok(
      Buffer.byteLength(part, 'utf8') <= 75,
      `Parte de ${Buffer.byteLength(part, 'utf8')} octetos`,
    );
  }
});
