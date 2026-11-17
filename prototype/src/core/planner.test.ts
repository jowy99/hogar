import { describe, expect, it } from 'vitest';
import { plan, type PlannerRequest, type PreviousPlan } from './planner';

const names = { a: 'Ana', l: 'Leo' };

const baseAvail: PlannerRequest['availability'] = [
  { accountId: 'a', start: '2026-11-16T15:00:00Z', end: '2026-11-16T21:00:00Z' },
  { accountId: 'a', start: '2026-11-17T15:00:00Z', end: '2026-11-17T21:00:00Z' },
  { accountId: 'a', start: '2026-11-18T15:00:00Z', end: '2026-11-18T21:00:00Z' },
  { accountId: 'a', start: '2026-11-19T15:00:00Z', end: '2026-11-19T21:00:00Z' },
  { accountId: 'a', start: '2026-11-20T15:00:00Z', end: '2026-11-20T21:00:00Z' },
  { accountId: 'l', start: '2026-11-21T09:00:00Z', end: '2026-11-21T13:00:00Z' },
];

function req(
  tasks: PlannerRequest['tasks'],
  availability: PlannerRequest['availability'] = baseAvail,
): PlannerRequest {
  return { week: '2026-W47', timeZone: 'Europe/Madrid', availability, tasks };
}

describe('planner', () => {
  it('AC-14: tarea fija de Leo en su hueco, tarea de Ana sin hueco', () => {
    const result = req([
      {
        occurrenceId: 'fixed',
        durationMin: 45,
        deadline: '2026-11-22T20:00:00Z',
        fixedAccountId: 'l',
        version: 1,
      },
      {
        occurrenceId: 'ana120',
        durationMin: 120,
        deadline: '2026-11-16T16:00:00Z',
        candidates: ['a'],
        version: 1,
      },
    ]);

    const res = plan(result, names);
    expect(res.proposals).toHaveLength(1);
    expect(res.proposals![0].accountId).toBe('l');
    expect(res.proposals![0].start).toBe('2026-11-21T09:00:00.000Z');
    expect(res.unassigned).toHaveLength(1);
    expect(res.unassigned![0].occurrenceId).toBe('ana120');
    expect(res.unassigned![0].reason).toContain('Ana');
    expect(res.unassigned![0].reason).toContain('120 min');
  });

  it('ventana preferida: coloca en la franja y lo menciona en el motivo', () => {
    const result = req([
      {
        occurrenceId: 'w1',
        durationMin: 30,
        deadline: '2026-11-17T21:00:00Z',
        window: { start: '2026-11-17T18:00:00Z', end: '2026-11-17T20:00:00Z' },
        version: 1,
      },
    ]);

    const res = plan(result, names);
    expect(res.proposals).toHaveLength(1);
    expect(res.proposals![0].start).toBe('2026-11-17T18:00:00.000Z');
    expect(res.proposals![0].reason).toContain('franja preferida');
  });

  it('ventana imposible: coloca fuera de la ventana', () => {
    const result = req([
      {
        occurrenceId: 'w2',
        durationMin: 30,
        deadline: '2026-11-19T21:00:00Z',
        window: { start: '2026-11-19T10:00:00Z', end: '2026-11-19T12:00:00Z' },
        version: 1,
      },
    ]);

    const res = plan(result, names);
    expect(res.proposals).toHaveLength(1);
    expect(res.proposals![0].start).toBe('2026-11-16T15:00:00.000Z');
    expect(res.proposals![0].reason).toContain('menos minutos');
  });

  it('reparto: tres tareas sin fija quedan 2 y 1, no 3 y 0', () => {
    const avail = [
      ...baseAvail,
      { accountId: 'l', start: '2026-11-16T09:00:00Z', end: '2026-11-16T17:00:00Z' },
    ];

    const result = req(
      [
        { occurrenceId: 'd1', durationMin: 30, deadline: '2026-11-16T17:00:00Z', version: 1 },
        { occurrenceId: 'd2', durationMin: 30, deadline: '2026-11-16T17:00:00Z', version: 1 },
        { occurrenceId: 'd3', durationMin: 30, deadline: '2026-11-16T17:00:00Z', version: 1 },
      ],
      avail,
    );

    const res = plan(result, names);
    expect(res.unassigned).toHaveLength(0);

    const counts: Record<string, number> = {};
    for (const p of res.proposals) {
      counts[p.accountId] = (counts[p.accountId] ?? 0) + 1;
    }
    const vals = Object.values(counts).sort();
    expect(vals).toEqual([1, 2]);
  });

  it('no se solapan: dos tareas de la misma persona no comparten tiempo', () => {
    const avail = [
      { accountId: 'a', start: '2026-11-17T09:00:00Z', end: '2026-11-17T21:00:00Z' },
    ];

    const result = req(
      [
        { occurrenceId: 'o1', durationMin: 60, deadline: '2026-11-17T21:00:00Z', version: 1 },
        { occurrenceId: 'o2', durationMin: 60, deadline: '2026-11-17T21:00:00Z', version: 1 },
      ],
      avail,
    );

    const res = plan(result, names);
    expect(res.unassigned).toHaveLength(0);

    const anAs = res.proposals
      .filter((p) => p.accountId === 'a')
      .map((p) => Date.parse(p.start))
      .sort((a, b) => a - b);

    expect(anAs).toHaveLength(2);
    expect(anAs[1]).toBeGreaterThanOrEqual(anAs[0] + 60 * 60000);
  });

  it('plan anterior: se mantiene si sigue siendo posible', () => {
    const prev: PreviousPlan = [
      { occurrenceId: 'p1', accountId: 'a', start: '2026-11-16T15:00:00Z' },
    ];

    const result = req(
      [
        { occurrenceId: 'p1', durationMin: 60, deadline: '2026-11-16T21:00:00Z', version: 2 },
      ],
      baseAvail,
    );

    const res = plan(result, names, prev);
    expect(res.proposals).toHaveLength(1);
    expect(res.proposals![0].start).toBe('2026-11-16T15:00:00.000Z');
    expect(res.proposals![0].reason).toBe('Se mantiene el plan anterior');
  });

  it('plan anterior: se recalcula si la persona ya no tiene ese hueco', () => {
    const prev: PreviousPlan = [
      { occurrenceId: 'p2', accountId: 'a', start: '2026-11-16T15:00:00Z' },
    ];

    // Sin el bloque 15:00-16:00, el slot anterior desaparece
    const avail = [
      { accountId: 'a', start: '2026-11-16T17:00:00Z', end: '2026-11-16T21:00:00Z' },
      ...baseAvail.slice(1), // martes a sábado
    ];

    const result = req(
      [
        { occurrenceId: 'p2', durationMin: 60, deadline: '2026-11-16T21:00:00Z', version: 2 },
      ],
      avail,
    );

    const res = plan(result, names, prev);
    expect(res.proposals).toHaveLength(1);
    expect(res.proposals![0].start).toBe('2026-11-16T17:00:00.000Z');
    expect(res.proposals![0].reason).not.toBe('Se mantiene el plan anterior');
  });

  it('determinista: mismo resultado con tareas en distinto orden', () => {
    const tasksA = [
      { occurrenceId: 'x', durationMin: 30, deadline: '2026-11-17T21:00:00Z', version: 1 },
      { occurrenceId: 'y', durationMin: 60, deadline: '2026-11-16T21:00:00Z', version: 1 },
      { occurrenceId: 'z', durationMin: 45, deadline: '2026-11-18T21:00:00Z', fixedAccountId: 'l', version: 1 },
    ];

    const tasksB = [...tasksA].sort(() => Math.random() - 0.5);

    const resA = plan(req(tasksA), names);
    const resB = plan(req(tasksB), names);

    expect(resA.proposals).toEqual(resB.proposals);
    expect(resA.unassigned).toEqual(resB.unassigned);
  });

  it('plan anterior con otra persona ocupando esa hora → se mantiene', () => {
    const prev: PreviousPlan = [
      { occurrenceId: 'p3', accountId: 'a', start: '2026-11-16T15:00:00Z' },
    ];

    const avail: PlannerRequest['availability'] = [
      { accountId: 'a', start: '2026-11-16T15:00:00Z', end: '2026-11-16T21:00:00Z' },
      { accountId: 'l', start: '2026-11-16T15:00:00Z', end: '2026-11-16T16:00:00Z' },
    ];

    const result = req(
      [
        { occurrenceId: 'p3', durationMin: 60, deadline: '2026-11-16T21:00:00Z', version: 2 },
      ],
      avail,
    );

    const res = plan(result, names, prev);
    expect(res.proposals).toHaveLength(1);
    expect(res.proposals![0].accountId).toBe('a');
    expect(res.proposals![0].start).toBe('2026-11-16T15:00:00.000Z');
    expect(res.proposals![0].reason).toBe('Se mantiene el plan anterior');
  });

  it('plan anterior fuera de la ventana pero válido → se mantiene', () => {
    const prev: PreviousPlan = [
      { occurrenceId: 'p4', accountId: 'a', start: '2026-11-16T15:00:00Z' },
    ];

    const result = req(
      [
        {
          occurrenceId: 'p4',
          durationMin: 60,
          deadline: '2026-11-16T21:00:00Z',
          window: { start: '2026-11-16T18:00:00Z', end: '2026-11-16T20:00:00Z' },
          version: 2,
        },
      ],
      baseAvail,
    );

    const res = plan(result, names, prev);
    expect(res.proposals).toHaveLength(1);
    expect(res.proposals![0].accountId).toBe('a');
    expect(res.proposals![0].start).toBe('2026-11-16T15:00:00.000Z');
    expect(res.proposals![0].reason).toBe('Se mantiene el plan anterior');
  });

  it('desempate por hueco más temprano: Leo 10:00 gana a Ana 12:00', () => {
    const avail: PlannerRequest['availability'] = [
      { accountId: 'a', start: '2026-11-16T12:00:00Z', end: '2026-11-16T21:00:00Z' },
      { accountId: 'l', start: '2026-11-16T10:00:00Z', end: '2026-11-16T13:00:00Z' },
    ];

    const result = req(
      [
        { occurrenceId: 't1', durationMin: 30, deadline: '2026-11-16T21:00:00Z', version: 1 },
      ],
      avail,
    );

    const res = plan(result, names);
    expect(res.proposals).toHaveLength(1);
    expect(res.proposals![0].accountId).toBe('l');
    expect(res.proposals![0].start).toBe('2026-11-16T10:00:00.000Z');
  });

  it('ventana sin hueco: coloca en el primer hueco y no menciona la franja', () => {
    const avail: PlannerRequest['availability'] = [
      { accountId: 'a', start: '2026-11-16T09:00:00Z', end: '2026-11-16T21:00:00Z' },
    ];

    const result = req(
      [
        {
          occurrenceId: 'w3',
          durationMin: 30,
          deadline: '2026-11-16T21:00:00Z',
          window: { start: '2026-11-16T06:00:00Z', end: '2026-11-16T07:00:00Z' },
          version: 1,
        },
      ],
      avail,
    );

    const res = plan(result, names);
    expect(res.proposals).toHaveLength(1);
    expect(res.proposals![0].start).toBe('2026-11-16T09:00:00.000Z');
    expect(res.proposals![0].reason).not.toContain('franja');
  });
});
