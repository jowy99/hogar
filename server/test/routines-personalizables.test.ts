import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import {
  occurrenceDates,
  baseAssignee,
  occurrences,
  splitRoutine,
} from '../../contracts/lib/routines.ts';
import type { Routine } from '../../contracts/lib/routines.ts';

/* ------------------------------------------------------------------ */
/*  1. Mensual día 31 desde 2026-01-31                                */
/* ------------------------------------------------------------------ */

test('mensual día 31: enero-abril 2026 da 01-31, 02-28, 03-31, 04-30', () => {
  const r: Routine = {
    title: 'Mensual 31',
    durationMin: 30,
    startDate: '2026-01-31',
    recurrence: { every: 'month', interval: 1, weekdays: [], monthDay: 31 },
    assignment: { mode: 'fixed', people: ['Ana'] },
    window: null,
    active: true,
  };
  const dates = occurrenceDates(r, '2026-01-01', '2026-04-30');
  assert.equal(dates.length, 4);
  assert.equal(dates[0].date, '2026-01-31');
  assert.equal(dates[0].index, 0);
  assert.equal(dates[1].date, '2026-02-28');
  assert.equal(dates[1].index, 1);
  assert.equal(dates[2].date, '2026-03-31');
  assert.equal(dates[2].index, 2);
  assert.equal(dates[3].date, '2026-04-30');
  assert.equal(dates[3].index, 3);
});

/* ------------------------------------------------------------------ */
/*  2. Mensual interval 2 desde 2026-01-15                            */
/* ------------------------------------------------------------------ */

test('mensual interval 2: enero-junio 2026 da 01-15, 03-15, 05-15', () => {
  const r: Routine = {
    title: 'Mensual cada 2',
    durationMin: 30,
    startDate: '2026-01-15',
    recurrence: { every: 'month', interval: 2, weekdays: [], monthDay: 15 },
    assignment: { mode: 'fixed', people: ['Ana'] },
    window: null,
    active: true,
  };
  const dates = occurrenceDates(r, '2026-01-01', '2026-06-30');
  assert.equal(dates.length, 3);
  assert.equal(dates[0].date, '2026-01-15');
  assert.equal(dates[0].index, 0);
  assert.equal(dates[1].date, '2026-03-15');
  assert.equal(dates[1].index, 1);
  assert.equal(dates[2].date, '2026-05-15');
  assert.equal(dates[2].index, 2);
});

/* ------------------------------------------------------------------ */
/*  3. endDate 2026-11-25 en diaria desde 2026-11-23                  */
/* ------------------------------------------------------------------ */

test('endDate corta ocurrencias: diaria desde 11-23, endDate 11-25, rango 11-23..11-30 da 3', () => {
  const r: Routine = {
    title: 'Diaria con endDate',
    durationMin: 30,
    startDate: '2026-11-23',
    endDate: '2026-11-25',
    recurrence: { every: 'day', interval: 1, weekdays: [] },
    assignment: { mode: 'fixed', people: ['Ana'] },
    window: null,
    active: true,
  };
  const dates = occurrenceDates(r, '2026-11-23', '2026-11-30');
  assert.equal(dates.length, 3);
  assert.equal(dates[0].date, '2026-11-23');
  assert.equal(dates[1].date, '2026-11-24');
  assert.equal(dates[2].date, '2026-11-25');
});

/* ------------------------------------------------------------------ */
/*  4. time común + times por día de semana                           */
/* ------------------------------------------------------------------ */

test('semanal lunes y sábado: time 18:00, times {5: 10:00} → lunes 18:00, sábado 10:00', () => {
  const r: Routine = {
    title: 'Lunes y sábado',
    durationMin: 30,
    startDate: '2026-11-09', // lunes
    recurrence: { every: 'week', interval: 1, weekdays: [0, 5] },
    assignment: { mode: 'fixed', people: ['Ana'] },
    window: null,
    time: '18:00',
    times: { '5': '10:00' },
    active: true,
  };
  const occs = occurrences('r1', r, '2026-11-09', '2026-11-15', []);
  assert.equal(occs.length, 2);
  assert.equal(occs[0].date, '2026-11-09');
  assert.equal(occs[0].time, '18:00'); // lunes → time
  assert.equal(occs[1].date, '2026-11-14');
  assert.equal(occs[1].time, '10:00'); // sábado → times[5]
});

test('semanal lunes y sábado: times {5: null} → sábado null', () => {
  const r: Routine = {
    title: 'Lunes y sábado null',
    durationMin: 30,
    startDate: '2026-11-09',
    recurrence: { every: 'week', interval: 1, weekdays: [0, 5] },
    assignment: { mode: 'fixed', people: ['Ana'] },
    window: null,
    time: '18:00',
    times: { '5': null },
    active: true,
  };
  const occs = occurrences('r1', r, '2026-11-09', '2026-11-15', []);
  assert.equal(occs.length, 2);
  assert.equal(occs[0].time, '18:00');
  assert.equal(occs[1].time, null);
});

/* ------------------------------------------------------------------ */
/*  5. weekday: byWeekday asigna por día de la semana                 */
/* ------------------------------------------------------------------ */

test('weekday: byWeekday {0: ana, 2: leo} semanal lunes y miércoles', () => {
  const r: Routine = {
    title: 'Weekday',
    durationMin: 30,
    startDate: '2026-11-09', // lunes
    recurrence: { every: 'week', interval: 1, weekdays: [0, 2] },
    assignment: { mode: 'weekday', people: [], byWeekday: { '0': 'ana', '2': 'leo' } },
    window: null,
    active: true,
  };
  const occs = occurrences('r1', r, '2026-11-09', '2026-11-15', []);
  assert.equal(occs.length, 2);
  assert.equal(occs[0].assignee, 'ana'); // lunes
  assert.equal(occs[1].assignee, 'leo'); // miércoles
});

/* ------------------------------------------------------------------ */
/*  6. skip en segundo turno de rotación 3 personas                   */
/* ------------------------------------------------------------------ */

test('skip en segundo turno: rotación diaria [ana, leo, nora] 3 personas, tercero sigue de nora', () => {
  const r: Routine = {
    title: 'Skip test',
    durationMin: 30,
    startDate: '2026-11-09',
    recurrence: { every: 'day', interval: 1, weekdays: [] },
    assignment: { mode: 'rotating', people: ['ana', 'leo', 'nora'] },
    window: null,
    active: true,
    exceptions: [{ date: '2026-11-10', skip: true }],
  };
  const occs = occurrences('r1', r, '2026-11-09', '2026-11-15', []);
  // Quitar el turno del día 10 (de leo) no corre la rotación: el 11 sigue siendo de nora y el 12, de ana.
  assert.equal(occs.length, 6);
  assert.deepEqual(occs.slice(0, 3).map((o) => [o.date, o.assignee]), [['2026-11-09', 'ana'], ['2026-11-11', 'nora'], ['2026-11-12', 'ana']]);
});

/* ------------------------------------------------------------------ */
/*  7. Excepción con assigneeId, time y title                         */
/* ------------------------------------------------------------------ */

test('excepción con assigneeId, time y title: se aplican solo ese día', () => {
  const r: Routine = {
    title: 'Normal',
    durationMin: 30,
    startDate: '2026-11-09',
    recurrence: { every: 'day', interval: 1, weekdays: [] },
    assignment: { mode: 'rotating', people: ['ana', 'leo'] },
    window: null,
    time: '09:00',
    active: true,
    exceptions: [
      { date: '2026-11-11', skip: false, time: '14:00', title: 'Especial', durationMin: 60, assigneeId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' },
    ],
  };
  const occs = occurrences('r1', r, '2026-11-09', '2026-11-13', []);
  // 09: ana, 09:00, Normal; 10: leo, 09:00, Normal; 11: a1b2..., 14:00, Especial, 60; 12: ana, 09:00, Normal; 13: leo, 09:00, Normal
  assert.equal(occs[0].assignee, 'ana');
  assert.equal(occs[0].time, '09:00');
  assert.equal(occs[0].title, 'Normal');
  assert.equal(occs[0].durationMin, 30);

  assert.equal(occs[2].assignee, 'a1b2c3d4-e5f6-7890-abcd-ef1234567890');
  assert.equal(occs[2].time, '14:00');
  assert.equal(occs[2].title, 'Especial');
  assert.equal(occs[2].durationMin, 60);
});

/* ------------------------------------------------------------------ */
/*  8. Relevo confirmado gana a exception assigneeId                  */
/* ------------------------------------------------------------------ */

test('relevo confirmado gana a exception assigneeId', () => {
  const r: Routine = {
    title: 'Swap vs exception',
    durationMin: 30,
    startDate: '2026-11-09',
    recurrence: { every: 'day', interval: 1, weekdays: [] },
    assignment: { mode: 'rotating', people: ['ana', 'leo'] },
    window: null,
    active: true,
    exceptions: [{ date: '2026-11-09', assigneeId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' }],
  };
  const swaps = [
    {
      occurrence: { routineId: 'r1', date: '2026-11-09' },
      from: 'ana',
      to: 'leo',
      acceptedByFrom: true,
      acceptedByTo: true,
      compensation: null,
      status: 'confirmed' as const,
      basedOnVersion: 1,
    },
  ];
  const occs = occurrences('r1', r, '2026-11-09', '2026-11-11', swaps);
  // swap gana sobre exception assigneeId
  assert.equal(occs[0].assignee, 'leo');
  assert.equal(occs[0].swappedBy, 'ana');
});

/* ------------------------------------------------------------------ */
/*  9. splitRoutine rotación diaria                                   */
/* ------------------------------------------------------------------ */

test('splitRoutine diaria [ana, leo, nora] desde 2026-11-23 partida en 2026-11-25', () => {
  const r: Routine = {
    title: 'Split diaria',
    durationMin: 30,
    startDate: '2026-11-23',
    recurrence: { every: 'day', interval: 1, weekdays: [] },
    assignment: { mode: 'rotating', people: ['ana', 'leo', 'nora'] },
    window: null,
    active: true,
  };
  const { before, after } = splitRoutine(r, '2026-11-25');

  assert.equal(before.endDate, '2026-11-24');
  // after.startDate = 2026-11-25 (primer día en o después de date)
  assert.equal(after.startDate, '2026-11-25');
  // Rotación: 23=ana, 24=leo, 25=nora → after empieza con nora
  const afterDates = occurrenceDates(after, '2026-11-25', '2026-11-27');
  assert.equal(afterDates.length, 3);
  // after.people rotada para que 25 sea nora
  assert.equal(baseAssignee(after, 0, '2026-11-25'), 'nora');
  assert.equal(baseAssignee(after, 1, '2026-11-26'), 'ana');
  // Original no cambia
  assert.equal(r.endDate, undefined);
});

/* ------------------------------------------------------------------ */
/*  10. splitRoutine semanal (lunes) partida un miércoles             */
/* ------------------------------------------------------------------ */

test('splitRoutine semanal lunes partida miércoles: after.startDate es lunes siguiente', () => {
  const r: Routine = {
    title: 'Split semanal',
    durationMin: 30,
    startDate: '2026-11-09', // lunes
    recurrence: { every: 'week', interval: 1, weekdays: [0] },
    assignment: { mode: 'fixed', people: ['ana'] },
    window: null,
    active: true,
  };
  const { before, after } = splitRoutine(r, '2026-11-11'); // miércoles

  assert.equal(before.endDate, '2026-11-10');
  // after.startDate debe ser el lunes siguiente (2026-11-16)
  assert.equal(after.startDate, '2026-11-16');
});

test('splitRoutine mensual del día 31 partida en febrero: la nueva sigue cayendo el 31 cuando existe', () => {
  const r: Routine = {
    title: 'Mensual', durationMin: 30, startDate: '2026-01-31',
    recurrence: { every: 'month', interval: 1, weekdays: [] },
    assignment: { mode: 'fixed', people: ['ana'] }, window: null, active: true,
  };
  const { after } = splitRoutine(r, '2026-02-10');
  assert.deepEqual(occurrenceDates(after, '2026-02-01', '2026-03-31').map((o) => o.date), ['2026-02-28', '2026-03-31']);
});
