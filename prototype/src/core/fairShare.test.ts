import { describe, expect, it } from 'vitest';

import { fairShare } from './fairShare';

describe('fairShare', () => {
  const members = [
    { id: 'a', name: 'Ana' },
    { id: 'l', name: 'Leo' },
    { id: 'n', name: 'Nora' },
  ];

  const base = {
    members,
    from: '2026-11-16',
    to: '2026-11-22',
  };

  it('distribuye tareas y turnos de la semana', () => {
    const result = fairShare({
      ...base,
      tasks: [
        { assigneeId: 'a', date: '2026-11-16', durationMin: 30, done: true },
        { assigneeId: 'a', date: '2026-11-17', done: false },
      ],
      turns: [
        { assignee: 'l', date: '2026-11-18', durationMin: 60 },
        { assignee: null, date: '2026-11-19', durationMin: 20 },
      ],
    });

    const leo = result.people[0];
    const ana = result.people[1];
    const nora = result.people[2];

    expect(leo.assignedMin).toBe(60);
    expect(ana.assignedMin).toBe(45);
    expect(ana.doneMin).toBe(30);
    expect(nora.assignedMin).toBe(0);
    expect(result.totalMin).toBe(105);
    expect(result.maxGapMin).toBe(60);
  });

  it('ignora tareas fuera del rango', () => {
    const result = fairShare({
      ...base,
      tasks: [
        { assigneeId: 'a', date: '2026-11-16', durationMin: 30, done: false },
        { assigneeId: 'a', date: '2026-11-23', durationMin: 50, done: false },
      ],
      turns: [],
    });

    expect(result.totalMin).toBe(30);
    expect(result.people.find((p) => p.accountId === 'a')!.assignedMin).toBe(30);
  });

  it('usa defaultMin para tareas sin duración', () => {
    const result = fairShare({
      ...base,
      tasks: [
        { assigneeId: 'a', date: '2026-11-16', done: false },
      ],
      turns: [],
      defaultMin: 10,
    });

    expect(result.totalMin).toBe(10);
    expect(result.people.find((p) => p.accountId === 'a')!.assignedMin).toBe(10);
  });

  it('sin tareas ni turnos devuelve todos a cero', () => {
    const result = fairShare({
      ...base,
      tasks: [],
      turns: [],
    });

    expect(result.totalMin).toBe(0);
    expect(result.maxGapMin).toBe(0);
    for (const p of result.people) {
      expect(p.assignedMin).toBe(0);
      expect(p.doneMin).toBe(0);
      expect(p.pct).toBe(0);
    }
  });

  it('ignora tareas de ids que no son miembros', () => {
    const result = fairShare({
      ...base,
      tasks: [
        { assigneeId: 'x', date: '2026-11-16', durationMin: 100, done: false },
      ],
      turns: [],
    });

    expect(result.totalMin).toBe(0);
    expect(result.people.find((p) => p.accountId === 'a')!.assignedMin).toBe(0);
  });
});
