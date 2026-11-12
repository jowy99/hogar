import { describe, expect, it } from 'vitest'
import { occurrences, type Routine } from './routines'

describe('rutinas compartidas con el servidor', () => {
  it('la app calcula la misma rotación que el servidor', () => {
    const r: Routine = {
      title: 'Cocinar la cena', durationMin: 60, startDate: '2026-11-09',
      recurrence: { every: 'week', interval: 1, weekdays: [0, 1, 2, 3, 4] },
      assignment: { mode: 'rotating', people: ['ana', 'leo'] }, window: null, active: true,
    }
    expect(occurrences('r1', r, '2026-11-09', '2026-11-11', []).map((o) => o.assignee)).toEqual(['ana', 'leo', 'ana'])
  })
})
