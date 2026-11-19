import { describe, it, expect } from 'vitest'
import { longDate, dayLabel, shortDate, addDays } from './dates'

describe('longDate', () => {
  it('formatea «Miércoles, 11 de noviembre»', () => {
    expect(longDate('2026-11-11')).toBe('Miércoles, 11 de noviembre')
  })
})

describe('dayLabel', () => {
  it('formatea «Miércoles 11»', () => {
    expect(dayLabel('2026-11-11')).toBe('Miércoles 11')
  })
})

describe('shortDate', () => {
  it('formatea «Mié 11 nov»', () => {
    expect(shortDate('2026-11-11')).toBe('Mié 11 nov')
  })
})

describe('addDays', () => {
  it('suma un día', () => {
    expect(addDays('2026-11-11', 1)).toBe('2026-11-12')
  })
  it('resta once días cruzando el mes', () => {
    expect(addDays('2026-11-11', -11)).toBe('2026-10-31')
  })
  it('pasa de diciembre de 2026 a enero de 2027', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })
  it('con cero días devuelve la misma fecha', () => {
    expect(addDays('2026-11-11', 0)).toBe('2026-11-11')
  })
  it('cruza el cambio de hora de octubre', () => {
    expect(addDays('2026-10-24', 2)).toBe('2026-10-26')
  })
})
