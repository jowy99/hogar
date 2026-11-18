import { describe, it, expect } from 'vitest'
import {
  isoFromLocal,
  addDaysIso,
  mondayOf,
  weekDates,
  weekRangeLabel,
  daysBetween,
  shiftDates,
} from './weeks'

describe('isoFromLocal', () => {
  it('devuelve el día LOCAL como YYYY-MM-DD', () => {
    // 23:30 en zona horaria positiva (UTC+1) sigue siendo 11 de noviembre local
    expect(isoFromLocal(new Date(2026, 10, 11, 23, 30))).toBe('2026-11-11')
  })

  it('maneja medianoche', () => {
    expect(isoFromLocal(new Date(2026, 0, 1, 0, 0, 0))).toBe('2026-01-01')
  })
})

describe('addDaysIso', () => {
  it('suma días sin cruzar DST', () => {
    expect(addDaysIso('2026-03-28', 2)).toBe('2026-03-30')
  })

  it('cruza fin de año', () => {
    expect(addDaysIso('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('resta días (mes anterior)', () => {
    expect(addDaysIso('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('suma cero días', () => {
    expect(addDaysIso('2026-05-15', 0)).toBe('2026-05-15')
  })
})

describe('mondayOf', () => {
  it('miércoles → lunes esa semana', () => {
    expect(mondayOf('2026-11-11')).toBe('2026-11-09')
  })

  it('lunes → sí mismo', () => {
    expect(mondayOf('2026-11-09')).toBe('2026-11-09')
  })

  it('domingo → lunes esa semana', () => {
    expect(mondayOf('2026-11-15')).toBe('2026-11-09')
  })

  it('domingo de enero → diciembre anterior', () => {
    expect(mondayOf('2026-01-01')).toBe('2025-12-29')
  })
})

describe('weekDates', () => {
  it('devuelve 7 fechas de lunes a domingo', () => {
    expect(weekDates('2026-11-09')).toEqual([
      '2026-11-09',
      '2026-11-10',
      '2026-11-11',
      '2026-11-12',
      '2026-11-13',
      '2026-11-14',
      '2026-11-15',
    ])
  })
})

describe('weekRangeLabel', () => {
  it('mismo mes: "9 – 15 de noviembre"', () => {
    expect(weekRangeLabel('2026-11-09')).toBe('9 – 15 de noviembre')
  })

  it('mes distinto (mismo año): "30 de noviembre – 6 de diciembre"', () => {
    expect(weekRangeLabel('2026-11-30')).toBe('30 de noviembre – 6 de diciembre')
  })

  it('año distinto: "29 de diciembre de 2025 – 4 de enero de 2026"', () => {
    expect(weekRangeLabel('2025-12-29')).toBe('29 de diciembre de 2025 – 4 de enero de 2026')
  })
})

describe('daysBetween', () => {
  it('b − a en días', () => {
    expect(daysBetween('2026-11-09', '2026-11-16')).toBe(7)
  })

  it('orden inverso es negativo', () => {
    expect(daysBetween('2026-11-16', '2026-11-09')).toBe(-7)
  })

  it('mismo día es cero', () => {
    expect(daysBetween('2026-05-01', '2026-05-01')).toBe(0)
  })
})

describe('shiftDates', () => {
  it('desplaza strings YYYY-MM-DD dentro de objetos y arrays', () => {
    const input = {
      date: '2026-11-11',
      time: '18:00',
      at: '2026-11-11T08:00:00.000Z',
      list: ['2026-11-09'],
      n: 3,
    }
    const result = shiftDates(input, 7)

    expect(result).toEqual({
      date: '2026-11-18',
      time: '18:00',
      at: '2026-11-11T08:00:00.000Z',
      list: ['2026-11-16'],
      n: 3,
    })

    // La entrada no cambia
    expect(input.date).toBe('2026-11-11')
    expect(input.list[0]).toBe('2026-11-09')
  })

  it('no muta la entrada', () => {
    const arr = ['2026-01-01', '2026-01-08']
    const result = shiftDates(arr, 2)
    expect(result).toEqual(['2026-01-03', '2026-01-10'])
    expect(arr).toEqual(['2026-01-01', '2026-01-08'])
  })

  it('ignora strings que no son YYYY-MM-DD', () => {
    expect(shiftDates('hola', 5)).toBe('hola')
    expect(shiftDates('18:00', 5)).toBe('18:00')
    expect(shiftDates('abc-def-ghi', 5)).toBe('abc-def-ghi')
  })

  it('maneja objetos anidados', () => {
    const input = { a: { date: '2026-03-01' } }
    expect(shiftDates(input, 1)).toEqual({ a: { date: '2026-03-02' } })
  })

  it('maneja arrays vacíos', () => {
    expect(shiftDates([], 5)).toEqual([])
  })

  it('maneja números y booleanos sin cambiarlos', () => {
    expect(shiftDates(42, 5)).toBe(42)
    expect(shiftDates(true, 5)).toBe(true)
    expect(shiftDates(null, 5)).toBeNull()
  })
})
