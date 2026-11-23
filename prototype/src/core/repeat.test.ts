import { describe, expect, it } from 'vitest'
import { blankRepeat, buildRoutine, describeRoutine, draftFromRoutine, isFirstTurn, repeatError, withException, type RepeatDraft } from './repeat'
import { occurrences } from './routines'

const base = { title: 'Fregar', durationMin: 20, startDate: '2026-11-23' }
const draft = (p: Partial<RepeatDraft>): RepeatDraft => ({ ...blankRepeat('2026-11-23', 'ana'), every: 'week', ...p })
const turns = (d: RepeatDraft, to = '2026-11-29') => occurrences('r', buildRoutine(d, base), '2026-11-23', to, []).map((o) => [o.date.slice(8), o.assignee, o.time])

describe('repeat', () => {
  it('parte del día y la persona de la tarea', () => {
    expect(blankRepeat('2026-11-28', 'leo')).toMatchObject({ every: 'none', weekdays: [5], monthDay: 28, people: ['leo'] })
  })
  it('hora común y hora distinta por día', () => {
    expect(turns(draft({ weekdays: [5, 0], time: '18:00' }))).toEqual([['23', 'ana', '18:00'], ['28', 'ana', '18:00']])
    expect(turns(draft({ weekdays: [0, 2, 5], time: '18:00', perDayTime: true, times: { 5: '10:00', 2: '' } }))).toEqual([['23', 'ana', '18:00'], ['25', 'ana', null], ['28', 'ana', '10:00']])
  })
  it('por turnos respeta el orden elegido', () => {
    expect(turns(draft({ every: 'day', who: 'rotating', people: ['leo', 'ana'] }), '2026-11-25')).toEqual([['23', 'leo', null], ['24', 'ana', null], ['25', 'leo', null]])
  })
  it('según el día', () => {
    expect(turns(draft({ weekdays: [0, 1], who: 'weekday', byWeekday: { 0: 'ana', 1: 'leo', 4: 'nora' } }))).toEqual([['23', 'ana', null], ['24', 'leo', null]])
  })
  it('avisa de lo que falta', () => {
    expect(repeatError(draft({ weekdays: [] }), base.startDate)).toMatch(/día de la semana/)
    expect(repeatError(draft({ who: 'rotating', people: ['ana'] }), base.startDate)).toMatch(/dos personas/)
    expect(repeatError(draft({ who: 'weekday', weekdays: [0, 1], byWeekday: { 0: 'ana' } }), base.startDate)).toMatch(/cada día/)
    expect(repeatError(draft({ endDate: '2026-11-01' }), base.startDate)).toMatch(/final/)
    expect(repeatError(draft({ every: 'none', weekdays: [] }), base.startDate)).toBeNull()
  })
  it('una rutina vuelve igual tras pasar por el formulario', () => {
    const r = buildRoutine(draft({ every: 'month', monthDay: 31, interval: 2, time: '09:00', endDate: '2027-01-31' }), base)
    expect(buildRoutine(draftFromRoutine(r), base)).toEqual(r)
  })
  it('describe en palabras', () => {
    expect(describeRoutine(buildRoutine(draft({ weekdays: [5, 0], who: 'rotating', people: ['a', 'b'] }), base), (x) => x.toUpperCase())).toBe('Cada lunes y sábado, por turnos: A y B')
  })
  it('la excepción de un día sustituye a la anterior del mismo día', () => {
    const r = withException(withException(buildRoutine(draft({}), base), { date: '2026-11-30', time: '10:00' }), { date: '2026-11-30', skip: true })
    expect(r.exceptions).toEqual([{ date: '2026-11-30', skip: true }])
  })
  it('reconoce el primer turno', () => {
    const r = buildRoutine(draft({ weekdays: [2] }), base)
    expect(isFirstTurn(r, '2026-11-25')).toBe(true)
    expect(isFirstTurn(r, '2026-12-02')).toBe(false)
  })
})
