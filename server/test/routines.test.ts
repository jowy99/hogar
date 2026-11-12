import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import {
  occurrenceDates,
  baseAssignee,
  occurrences,
  canConfirmSwap,
} from '../../contracts/lib/routines.ts';
import type { Routine } from '../../contracts/lib/routines.ts';

/* ------------------------------------------------------------------ */
/*  fixture helpers                                                    */
/* ------------------------------------------------------------------ */

function dayRoutine(interval = 1): any {
  return {
    title: 'Aseo',
    durationMin: 30,
    startDate: '2026-11-09',
    recurrence: { every: 'day', interval, weekdays: [] },
    assignment: { mode: 'rotating', people: ['Ana', 'Leo'] },
    window: null,
    active: true,
  };
}

function weekRoutine(interval = 1, weekdays = [0, 1, 2, 3, 4]): any {
  return {
    title: 'Jardín',
    durationMin: 60,
    startDate: '2026-11-09',
    recurrence: { every: 'week', interval, weekdays },
    assignment: { mode: 'rotating', people: ['Ana', 'Leo'] },
    window: null,
    active: true,
  };
}

/* ------------------------------------------------------------------ */
/*  occurrenceDates: diaria con interval 2                           */
/* ------------------------------------------------------------------ */

test('occurrenceDates diaria con interval 2 (09–15)', () => {
  const r = dayRoutine(2);
  const dates = occurrenceDates(r, '2026-11-09', '2026-11-15');
  assert.equal(dates.length, 4);
  assert.equal(dates[0].date, '2026-11-09');
  assert.equal(dates[0].index, 0);
  assert.equal(dates[1].date, '2026-11-11');
  assert.equal(dates[1].index, 1);
  assert.equal(dates[2].date, '2026-11-13');
  assert.equal(dates[2].index, 2);
  assert.equal(dates[3].date, '2026-11-15');
  assert.equal(dates[3].index, 3);
});

/* ------------------------------------------------------------------ */
/*  occurrenceDates: semanal lunes a viernes                         */
/* ------------------------------------------------------------------ */

test('occurrenceDates semanal L-V, semana 1 (09–15)', () => {
  const r = weekRoutine();
  const dates = occurrenceDates(r, '2026-11-09', '2026-11-15');
  assert.equal(dates.length, 5);
  assert.equal(dates[0].date, '2026-11-09');
  assert.equal(dates[4].date, '2026-11-13');
});

test('occurrenceDates semanal L-V, semana 2 (16–22), índices siguen', () => {
  const r = weekRoutine();
  const dates = occurrenceDates(r, '2026-11-16', '2026-11-22');
  assert.equal(dates.length, 5);
  assert.equal(dates[0].index, 5);
  assert.equal(dates[4].index, 9);
});

/* ------------------------------------------------------------------ */
/*  occurrenceDates: semanal con interval 2                          */
/* ------------------------------------------------------------------ */

test('occurrenceDates semanal con interval 2: semana 1 sí, semana 2 no', () => {
  const r = weekRoutine(2);
  const s1 = occurrenceDates(r, '2026-11-09', '2026-11-15');
  const s2 = occurrenceDates(r, '2026-11-16', '2026-11-22');
  const s3 = occurrenceDates(r, '2026-11-23', '2026-11-29');
  assert.equal(s1.length, 5);
  assert.equal(s2.length, 0);
  assert.equal(s3.length, 5);
});

/* ------------------------------------------------------------------ */
/*  occurrenceDates: startDate en mitad de semana (miércoles 11)     */
/* ------------------------------------------------------------------ */

test('occurrenceDates: startDate miércoles 11, no incluye lunes 9 ni martes 10', () => {
  const r: Routine = {
    title: 'Tarea',
    durationMin: 30,
    startDate: '2026-11-11',
    recurrence: { every: 'week', interval: 1, weekdays: [0, 1, 2, 3, 4] },
    assignment: { mode: 'rotating', people: ['Ana', 'Leo'] },
    window: null,
    active: true,
  };
  const dates = occurrenceDates(r, '2026-11-09', '2026-11-15');
  assert.equal(dates.length, 3);
  assert.equal(dates[0].date, '2026-11-11');
  assert.equal(dates[1].date, '2026-11-12');
  assert.equal(dates[2].date, '2026-11-13');
});

/* ------------------------------------------------------------------ */
/*  baseAssignee: rotatoria Ana/Leo                                  */
/* ------------------------------------------------------------------ */

test('baseAssignee: rotación Ana/Leo — lunes Ana, martes Leo, miércoles Ana', () => {
  const r = weekRoutine();
  assert.equal(baseAssignee(r, 0), 'Ana');
  assert.equal(baseAssignee(r, 1), 'Leo');
  assert.equal(baseAssignee(r, 2), 'Ana');
});

/* ------------------------------------------------------------------ */
/*  baseAssignee: fija y voluntaria                                  */
/* ------------------------------------------------------------------ */

test('baseAssignee: modo fixed y voluntary', () => {
  const fixed = {
    ...dayRoutine(),
    assignment: { mode: 'fixed' as const, people: ['Carlos'] },
  };
  assert.equal(baseAssignee(fixed, 0), 'Carlos');
  assert.equal(baseAssignee(fixed, 5), 'Carlos');

  const vol = {
    ...dayRoutine(),
    assignment: { mode: 'voluntary' as const, people: ['Ana', 'Leo'] },
  };
  assert.equal(baseAssignee(vol, 0), null);
  assert.equal(baseAssignee(vol, 10), null);
});

/* ------------------------------------------------------------------ */
/*  AC-10: omitir ocurrencia no desplaza rotación                   */
/* ------------------------------------------------------------------ */

test('AC-10: omitir martes no cambia miércoles en rotación', () => {
  const r = weekRoutine();
  assert.equal(baseAssignee(r, 0), 'Ana'); // lunes
  assert.equal(baseAssignee(r, 1), 'Leo'); // martes
  assert.equal(baseAssignee(r, 2), 'Ana'); // miércoles — sigue Ana
});

/* ------------------------------------------------------------------ */
/*  occurrences: relevo confirmado sin compensación                  */
/* ------------------------------------------------------------------ */

test('occurrences: relevo confirmado sin compensación', () => {
  const r = dayRoutine();
  const swaps = [
    {
      occurrence: { routineId: 'r1', date: '2026-11-09' },
      from: 'Ana',
      to: 'Leo',
      acceptedByFrom: true,
      acceptedByTo: true,
      compensation: null,
      status: 'confirmed' as const,
      basedOnVersion: 1,
    },
  ];
  const occs = occurrences('r1', r, '2026-11-09', '2026-11-15', swaps);
  assert.equal(occs[0].assignee, 'Leo');
  assert.equal(occs[0].swappedBy, 'Ana');
  assert.equal(occs[1].assignee, 'Leo'); // siguiente conserva su plan (Leo por rotación)
  assert.equal(occs[1].swappedBy, null);
});

/* ------------------------------------------------------------------ */
/*  occurrences: intercambio con compensación                        */
/* ------------------------------------------------------------------ */

test('occurrences: intercambio con compensación', () => {
  const r = dayRoutine();
  const swaps = [
    {
      occurrence: { routineId: 'r1', date: '2026-11-09' },
      from: 'Ana',
      to: 'Leo',
      acceptedByFrom: true,
      acceptedByTo: true,
      compensation: { routineId: 'r1', date: '2026-11-11' },
      status: 'confirmed' as const,
      basedOnVersion: 1,
    },
  ];
  const occs = occurrences('r1', r, '2026-11-09', '2026-11-15', swaps);
  assert.equal(occs[0].assignee, 'Leo');
  assert.equal(occs[0].swappedBy, 'Ana');
  assert.equal(occs[1].assignee, 'Leo'); // nov 10: sin relevo ni compensación
  assert.equal(occs[1].swappedBy, null);
  assert.equal(occs[2].assignee, 'Ana'); // nov 11: compensación de Ana
  assert.equal(occs[2].swappedBy, 'Leo');
});

/* ------------------------------------------------------------------ */
/*  occurrences: proposed y rejected no cambian nada                 */
/* ------------------------------------------------------------------ */

test('occurrences: proposed no cambia nada', () => {
  const r = dayRoutine();
  const swaps = [
    {
      occurrence: { routineId: 'r1', date: '2026-11-09' },
      from: 'Ana',
      to: 'Leo',
      acceptedByFrom: true,
      acceptedByTo: true,
      compensation: null,
      status: 'proposed' as const,
      basedOnVersion: 1,
    },
  ];
  const occs = occurrences('r1', r, '2026-11-09', '2026-11-15', swaps);
  assert.equal(occs[0].assignee, 'Ana');
  assert.equal(occs[0].swappedBy, null);
});

test('occurrences: rejected no cambia nada', () => {
  const r = dayRoutine();
  const swaps = [
    {
      occurrence: { routineId: 'r1', date: '2026-11-09' },
      from: 'Ana',
      to: 'Leo',
      acceptedByFrom: true,
      acceptedByTo: true,
      compensation: null,
      status: 'rejected' as const,
      basedOnVersion: 1,
    },
  ];
  const occs = occurrences('r1', r, '2026-11-09', '2026-11-15', swaps);
  assert.equal(occs[0].assignee, 'Ana');
  assert.equal(occs[0].swappedBy, null);
});

/* ------------------------------------------------------------------ */
/*  canConfirmSwap: tres motivos de fallo y caso correcto            */
/* ------------------------------------------------------------------ */

test('canConfirmSwap: faltan aceptaciones', () => {
  const s = {
    occurrence: { routineId: 'r1', date: '2026-11-09' },
    from: 'Ana',
    to: 'Leo',
    acceptedByFrom: true,
    acceptedByTo: false,
    compensation: null,
    status: 'proposed' as const,
    basedOnVersion: 1,
  };
  const res = canConfirmSwap(s, 'Ana', 1);
  assert.equal(res.ok, false);
  assert.equal(
    res.reason,
    'Faltan aceptaciones: hacen falta las dos personas.',
  );
});

test('canConfirmSwap: turno ya no es de quien lo cede', () => {
  const s = {
    occurrence: { routineId: 'r1', date: '2026-11-09' },
    from: 'Ana',
    to: 'Leo',
    acceptedByFrom: true,
    acceptedByTo: true,
    compensation: null,
    status: 'proposed' as const,
    basedOnVersion: 1,
  };
  const res = canConfirmSwap(s, 'Leo', 1);
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'El turno ya no es de quien lo cede.');
});

test('canConfirmSwap: rutina cambió desde propuesta', () => {
  const s = {
    occurrence: { routineId: 'r1', date: '2026-11-09' },
    from: 'Ana',
    to: 'Leo',
    acceptedByFrom: true,
    acceptedByTo: true,
    compensation: null,
    status: 'proposed' as const,
    basedOnVersion: 1,
  };
  const res = canConfirmSwap(s, 'Ana', 2);
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'La rutina cambió desde que se propuso el relevo.');
});

test('canConfirmSwap: caso correcto', () => {
  const s = {
    occurrence: { routineId: 'r1', date: '2026-11-09' },
    from: 'Ana',
    to: 'Leo',
    acceptedByFrom: true,
    acceptedByTo: true,
    compensation: null,
    status: 'proposed' as const,
    basedOnVersion: 1,
  };
  const res = canConfirmSwap(s, 'Ana', 1);
  assert.equal(res.ok, true);
});

/* ------------------------------------------------------------------ */
/*  active: false → []                                               */
/* ------------------------------------------------------------------ */

test('occurrenceDates: active false devuelve []', () => {
  const r = { ...dayRoutine(), active: false };
  assert.equal(occurrenceDates(r, '2026-11-09', '2026-11-15').length, 0);
});

/* ------------------------------------------------------------------ */
/*  Revisión: casos que no estaban cubiertos                           */
/* ------------------------------------------------------------------ */

test('revisión: si empieza un miércoles, el miércoles tiene índice 0 y es de la primera persona', () => {
  const r = { ...weekRoutine(), startDate: '2026-11-11' } as Routine;
  const occ = occurrences('r1', r, '2026-11-09', '2026-11-15', []);
  assert.deepEqual(occ.map((o) => [o.date, o.index, o.assignee]), [
    ['2026-11-11', 0, 'Ana'], ['2026-11-12', 1, 'Leo'], ['2026-11-13', 2, 'Ana'],
  ]);
});

test('revisión: días de la semana desordenados se recorren en orden de calendario', () => {
  const r = weekRoutine(1, [4, 0]) as Routine;
  assert.deepEqual(occurrenceDates(r, '2026-11-09', '2026-11-15'), [
    { date: '2026-11-09', index: 0 }, { date: '2026-11-13', index: 1 },
  ]);
});

test('revisión: un relevo de otra rutina el mismo día no cambia esta', () => {
  const r = weekRoutine() as Routine;
  const swapOtra = {
    occurrence: { routineId: 'otra', date: '2026-11-10' }, from: 'Leo', to: 'Ana',
    acceptedByFrom: true, acceptedByTo: true, compensation: { routineId: 'otra', date: '2026-11-11' },
    status: 'confirmed' as const, basedOnVersion: 1,
  };
  const occ = occurrences('r1', r, '2026-11-10', '2026-11-11', [swapOtra]);
  assert.deepEqual(occ.map((o) => [o.date, o.assignee, o.swappedBy]), [['2026-11-10', 'Leo', null], ['2026-11-11', 'Ana', null]]);
});
