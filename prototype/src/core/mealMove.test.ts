import { describe, it, expect } from 'vitest'
import { moveMeal } from './mealMove'
import type { Meal } from './model'

const m = (id: string, date: string, slot: 'comida' | 'cena'): Meal => ({
  id, date, slot, title: id, servings: 1, version: 1,
})

describe('moveMeal', () => {
  it('devuelve [] cuando la comida no existe', () => {
    const meals = [m('a', '2026-11-09', 'comida')]
    expect(moveMeal(meals, 'no', '2026-11-09', 'cena')).toEqual([])
  })

  it('devuelve [] cuando ya está en ese hueco', () => {
    const meals = [m('a', '2026-11-09', 'comida')]
    expect(moveMeal(meals, 'a', '2026-11-09', 'comida')).toEqual([])
  })

  it('devuelve un cambio cuando el hueco está libre', () => {
    const meals = [m('a', '2026-11-09', 'comida'), m('b', '2026-11-10', 'cena')]
    const result = moveMeal(meals, 'a', '2026-11-09', 'cena')
    expect(result).toEqual([{ meal: meals[0], patch: { date: '2026-11-09', slot: 'cena' } }])
  })

  it('devuelve dos cambios cuando hay que intercambiar', () => {
    const meals = [m('a', '2026-11-09', 'comida'), m('b', '2026-11-10', 'comida')]
    const result = moveMeal(meals, 'a', '2026-11-10', 'comida')
    expect(result).toHaveLength(2)
    expect(result![0]).toEqual({ meal: meals[0], patch: { date: '2026-11-10', slot: 'comida' } })
    expect(result![1]).toEqual({ meal: meals[1], patch: { date: '2026-11-09', slot: 'comida' } })
  })
})
