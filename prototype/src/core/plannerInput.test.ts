import { describe, expect, it } from 'vitest';
import { toIso, fromIso, weekDates, buildPlannerRequest } from './plannerInput';
import { plan } from './planner';

describe('plannerInput', () => {
  // ── 1. weekDates ──────────────────────────────────────────────
  it('weekDates devuelve los 7 días desde el lunes', () => {
    expect(weekDates('2026-11-16')).toEqual([
      '2026-11-16',
      '2026-11-17',
      '2026-11-18',
      '2026-11-19',
      '2026-11-20',
      '2026-11-21',
      '2026-11-22',
    ]);
  });

  // ── 2. fromIso / toIso roundtrip ──────────────────────────────
  it('fromIso(toIso(date, time)) devuelve date y time originales', () => {
    expect(fromIso(toIso('2026-11-17', '18:30'))).toEqual({
      date: '2026-11-17',
      time: '18:30',
    });
  });

  // ── 3. Sin eventos ni tareas ──────────────────────────────────
  it('sin eventos ni tareas: 14 huecos de 08:00 a 22:00', () => {
    const res = buildPlannerRequest({
      weekStart: '2026-11-16',
      timeZone: 'Europe/Madrid',
      memberIds: ['a', 'l'],
      events: [],
      tasks: [],
      turns: [],
    });

    expect(res.availability).toHaveLength(14);
    for (const entry of res.availability) {
      const expectedStart = toIso(entry.start.split('T')[0], '08:00');
      const expectedEnd = toIso(entry.start.split('T')[0], '22:00');
      expect(entry.start).toBe(expectedStart);
      expect(entry.end).toBe(expectedEnd);
    }
  });

  // ── 4. Evento de Ana el lunes 07:00-15:00 ────────────────────
  it('evento de Ana el lunes desplaza su disponibilidad a las 15:00', () => {
    const res = buildPlannerRequest({
      weekStart: '2026-11-16',
      timeZone: 'Europe/Madrid',
      memberIds: ['a', 'l'],
      events: [
        {
          id: 'e1',
          title: 'Médico',
          date: '2026-11-16',
          start: '07:00',
          end: '15:00',
          ownerId: 'a',
          audience: { household: false, roles: [], accounts: [], excluded: [], onlyMe: true },
          version: 1,
        },
      ],
      tasks: [],
      turns: [],
    });

    // Ana lunes: empieza a las 15:00
    const anaLunes = res.availability.filter(
      (a) => a.accountId === 'a' && a.start.startsWith('2026-11-16'),
    );
    expect(anaLunes).toHaveLength(1);
    expect(anaLunes[0].start).toContain('T15:00');

    // Leo sigue 08:00-22:00
    const leoLunes = res.availability.filter(
      (a) => a.accountId === 'l' && a.start.startsWith('2026-11-16'),
    );
    expect(leoLunes).toHaveLength(1);
    expect(leoLunes[0].start).toContain('T08:00');
    expect(leoLunes[0].end).toContain('T22:00');

    // El título «Médico» no aparece en el resultado
    const json = JSON.stringify(res);
    expect(json).not.toContain('Médico');
  });

  // ── 5. Solapamiento martes + tarea 18:00 ─────────────────────
  it('solapamiento de eventos y tarea en martes de Ana', () => {
    const res = buildPlannerRequest({
      weekStart: '2026-11-16',
      timeZone: 'Europe/Madrid',
      memberIds: ['a', 'l'],
      events: [
        {
          id: 'e2a',
          title: 'Reunión A',
          date: '2026-11-17',
          start: '10:00',
          end: '12:00',
          ownerId: 'a',
          audience: { household: false, roles: [], accounts: [], excluded: [], onlyMe: true },
          version: 1,
        },
        {
          id: 'e2b',
          title: 'Reunión B',
          date: '2026-11-17',
          start: '11:00',
          end: '13:00',
          ownerId: 'a',
          audience: { household: false, roles: [], accounts: [], excluded: [], onlyMe: true },
          version: 1,
        },
      ],
      tasks: [
        {
          id: 't1',
          title: 'Tarea Ana',
          date: '2026-11-17',
          time: '18:00',
          durationMin: 30,
          assigneeId: 'a',
          done: false,
          version: 1,
        },
      ],
      turns: [],
    });

    const anaMartes = res.availability.filter(
      (a) => a.accountId === 'a' && a.start.startsWith('2026-11-17'),
    );
    // Esperamos 3 huecos: 08:00-10:00, 13:00-18:00, 18:30-22:00
    expect(anaMartes).toHaveLength(3);
    expect(anaMartes[0].start).toContain('T08:00');
    expect(anaMartes[0].end).toContain('T10:00');
    expect(anaMartes[1].start).toContain('T13:00');
    expect(anaMartes[1].end).toContain('T18:00');
    expect(anaMartes[2].start).toContain('T18:30');
    expect(anaMartes[2].end).toContain('T22:00');

    // Tarea done no ocupa
    const resDone = buildPlannerRequest({
      weekStart: '2026-11-16',
      timeZone: 'Europe/Madrid',
      memberIds: ['a'],
      events: [],
      tasks: [
        {
          id: 't2',
          title: 'Hecha',
          date: '2026-11-18',
          time: '10:00',
          durationMin: 60,
          assigneeId: 'a',
          done: true,
          version: 1,
        },
      ],
      turns: [],
    });
    const anaMiercoles = resDone.availability.filter(
      (a) => a.accountId === 'a' && a.start.startsWith('2026-11-18'),
    );
    expect(anaMiercoles).toHaveLength(1);
    expect(anaMiercoles[0].start).toContain('T08:00');
    expect(anaMiercoles[0].end).toContain('T22:00');
  });

  // ── 6. Rotatorio vs voluntario ────────────────────────────────
  it('rotatorio → fixedAccountId; voluntario → candidates', () => {
    const resRot = buildPlannerRequest({
      weekStart: '2026-11-16',
      timeZone: 'Europe/Madrid',
      memberIds: ['a', 'l'],
      events: [],
      tasks: [],
      turns: [
        {
          routine: {
            id: 'r1',
            title: 'Fregar',
            durationMin: 30,
            startDate: '2026-11-16',
            recurrence: { every: 'week', interval: 1, weekdays: [1] },
            window: null,
            assignment: {
              mode: 'rotating',
              people: ['a', 'l'],
            },
            active: true,
            version: 1,
          },
          occurrence: {
            occurrenceId: 'o1',
            routineId: 'r1',
            date: '2026-11-17',
            index: 0,
            assignee: 'l',
            swappedBy: null, time: null, title: 'Rutina', durationMin: 30
          },
        },
      ],
    });
    expect(resRot.tasks[0].fixedAccountId).toBe('l');
    expect(resRot.tasks[0].candidates).toBeUndefined();

    const resVol = buildPlannerRequest({
      weekStart: '2026-11-16',
      timeZone: 'Europe/Madrid',
      memberIds: ['a', 'l'],
      events: [],
      tasks: [],
      turns: [
        {
          routine: {
            id: 'r2',
            title: 'Cocinar',
            durationMin: 60,
            startDate: '2026-11-16',
            recurrence: { every: 'week', interval: 1, weekdays: [1] },
            window: null,
            assignment: {
              mode: 'voluntary',
              people: ['a', 'l'],
            },
            active: true,
            version: 1,
          },
          occurrence: {
            occurrenceId: 'o2',
            routineId: 'r2',
            date: '2026-11-17',
            index: 0,
            assignee: null,
            swappedBy: null, time: null, title: 'Rutina', durationMin: 30
          },
        },
      ],
    });
    expect(resVol.tasks[0].candidates).toEqual(['a', 'l']);
    expect(resVol.tasks[0].fixedAccountId).toBeUndefined();
  });

  // ── 7. Ventana y rutina sin ventana ───────────────────────────
  it('ventana se traduce con toIso; sin ventana no tiene clave', () => {
    const res = buildPlannerRequest({
      weekStart: '2026-11-16',
      timeZone: 'Europe/Madrid',
      memberIds: ['a', 'l'],
      events: [],
      tasks: [],
      turns: [
        {
          routine: {
            id: 'r3',
            title: 'Limpieza',
            durationMin: 45,
            startDate: '2026-11-16',
            recurrence: { every: 'week', interval: 1, weekdays: [1] },
            window: { from: '19:00', to: '20:00' },
            assignment: {
              mode: 'fixed',
              people: ['a'],
            },
            active: true,
            version: 1,
          },
          occurrence: {
            occurrenceId: 'o3',
            routineId: 'r3',
            date: '2026-11-17',
            index: 0,
            assignee: 'a',
            swappedBy: null, time: null, title: 'Rutina', durationMin: 30
          },
        },
        {
          routine: {
            id: 'r4',
            title: 'Compras',
            durationMin: 30,
            startDate: '2026-11-16',
            recurrence: { every: 'week', interval: 1, weekdays: [1] },
            window: null,
            assignment: {
              mode: 'voluntary',
              people: ['a', 'l'],
            },
            active: true,
            version: 1,
          },
          occurrence: {
            occurrenceId: 'o4',
            routineId: 'r4',
            date: '2026-11-18',
            index: 0,
            assignee: null,
            swappedBy: null, time: null, title: 'Rutina', durationMin: 30
          },
        },
      ],
    });

    const conVentana = res.tasks.find((t) => t.occurrenceId === 'o3');
    expect(conVentana?.window).toEqual({
      start: toIso('2026-11-17', '19:00'),
      end: toIso('2026-11-17', '20:00'),
    });

    const sinVentana = res.tasks.find((t) => t.occurrenceId === 'o4');
    expect(sinVentana?.window).toEqual({
      start: toIso('2026-11-18', '08:00'),
      end: toIso('2026-11-18', '22:00'),
    });
  });

  // ── 8. Turno fuera de semana filtrado ─────────────────────────
  it('turno del 23 de noviembre no aparece', () => {
    const res = buildPlannerRequest({
      weekStart: '2026-11-16',
      timeZone: 'Europe/Madrid',
      memberIds: ['a', 'l'],
      events: [],
      tasks: [],
      turns: [
        {
          routine: {
            id: 'r5',
            title: 'Jardín',
            durationMin: 30,
            startDate: '2026-11-16',
            recurrence: { every: 'week', interval: 1, weekdays: [1] },
            window: null,
            assignment: {
              mode: 'fixed',
              people: ['a'],
            },
            active: true,
            version: 1,
          },
          occurrence: {
            occurrenceId: 'o5',
            routineId: 'r5',
            date: '2026-11-23',
            index: 0,
            assignee: 'a',
            swappedBy: null, time: null, title: 'Rutina', durationMin: 30
          },
        },
      ],
    });
    expect(res.tasks).toHaveLength(0);
  });

  // ── 9. Integración con plan() ─────────────────────────────────
  it('Ana ocupada lunes 08:00-22:00, turno fijo → unassigned', () => {
    const res = buildPlannerRequest({
      weekStart: '2026-11-16',
      timeZone: 'Europe/Madrid',
      memberIds: ['a', 'l'],
      events: [
        {
          id: 'eFull',
          title: 'Todo el día',
          date: '2026-11-16',
          start: '08:00',
          end: '22:00',
          ownerId: 'a',
          audience: { household: false, roles: [], accounts: [], excluded: [], onlyMe: true },
          version: 1,
        },
      ],
      tasks: [],
      turns: [
        {
          routine: {
            id: 'r6',
            title: 'Lavar platos',
            durationMin: 60,
            startDate: '2026-11-16',
            recurrence: { every: 'week', interval: 1, weekdays: [1] },
            window: null,
            assignment: {
              mode: 'fixed',
              people: ['a'],
            },
            active: true,
            version: 1,
          },
          occurrence: {
            occurrenceId: 'o6',
            routineId: 'r6',
            date: '2026-11-16',
            index: 0,
            assignee: 'a',
            swappedBy: null, time: null, title: 'Rutina', durationMin: 30
          },
        },
      ],
    });

    const planResult = plan(res, { a: 'Ana', l: 'Leo' });
    expect(planResult.unassigned).toHaveLength(1);
    expect(planResult.unassigned![0].occurrenceId).toBe('o6');
    expect(planResult.unassigned![0].reason).toContain('Ana');
  });

  // ── 10. Evento de Ana el miércoles 21:00-23:30 ─────────────────
  it('evento de Ana el miércoles recorta su disponibilidad a las 21:00', () => {
    const res = buildPlannerRequest({
      weekStart: '2026-11-16',
      timeZone: 'Europe/Madrid',
      memberIds: ['a', 'l'],
      events: [
        {
          id: 'eWed',
          title: 'Cena fuera',
          date: '2026-11-18',
          start: '21:00',
          end: '23:30',
          ownerId: 'a',
          audience: { household: false, roles: [], accounts: [], excluded: [], onlyMe: true },
          version: 1,
        },
      ],
      tasks: [],
      turns: [],
    });

    const anaMiercoles = res.availability.filter(
      (a) => a.accountId === 'a' && a.start.startsWith('2026-11-18'),
    );
    // El evento 21:00-23:30 se recorta a 21:00-22:00 (dayEnd), dejando 1 solo hueco
    expect(anaMiercoles).toHaveLength(1);
    expect(anaMiercoles[0].start).toContain('T08:00');
    expect(anaMiercoles[0].end).toContain('T21:00');
  });

  // ── 11. Sin ventana → día del turno, no lunes ──────────────────
  it('Ana libre toda la semana, turno fijo jueves 19 sin ventana → propuesta jueves 08:00', () => {
    const res = buildPlannerRequest({
      weekStart: '2026-11-16',
      timeZone: 'Europe/Madrid',
      memberIds: ['a', 'l'],
      events: [],
      tasks: [],
      turns: [
        {
          routine: {
            id: 'r10',
            title: 'Limpieza jueves',
            durationMin: 60,
            startDate: '2026-11-16',
            recurrence: { every: 'week', interval: 1, weekdays: [4] },
            window: null,
            assignment: {
              mode: 'fixed',
              people: ['a'],
            },
            active: true,
            version: 1,
          },
          occurrence: {
            occurrenceId: 'o10',
            routineId: 'r10',
            date: '2026-11-19',
            index: 0,
            assignee: 'a',
            swappedBy: null, time: null, title: 'Rutina', durationMin: 30
          },
        },
      ],
    });

    const task = res.tasks.find((t) => t.occurrenceId === 'o10');
    expect(task?.window).toEqual({
      start: toIso('2026-11-19', '08:00'),
      end: toIso('2026-11-19', '22:00'),
    });

    const planResult = plan(res, { a: 'Ana', l: 'Leo' });
    expect(planResult.proposals).toHaveLength(1);
    expect(planResult.proposals![0].start).toBe(toIso('2026-11-19', '08:00'));
    expect(planResult.unassigned).toHaveLength(0);
  });
});
