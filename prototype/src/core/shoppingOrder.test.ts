import { describe, test, expect } from 'vitest'
import type { ShoppingItem } from './model'
import { sortShopping, reorder } from './shoppingOrder'

const mk = (id: string, position?: number): ShoppingItem => ({
  id, name: id, qty: 1, unit: 'ud', purchased: false, source: 'manual', version: 1, position,
})

describe('sortShopping', () => {
  test('ordena por position ascendente', () => {
    const items = [mk('c', 3072), mk('a', 1024), mk('b', 2048)]
    const result = sortShopping(items)
    expect(result.map((i) => i.id)).toEqual(['a', 'b', 'c'])
  })

  test('pone sin posición al final en su orden original', () => {
    const items = [mk('c', 2048), mk('b'), mk('a', 1024)]
    const result = sortShopping(items)
    expect(result.map((i) => i.id)).toEqual(['a', 'c', 'b'])
  })

  test('lista vacía', () => {
    expect(sortShopping([])).toEqual([])
  })

  test('todos sin posición mantienen orden', () => {
    const items = [mk('c'), mk('b'), mk('a')]
    expect(sortShopping(items).map((i) => i.id)).toEqual(['c', 'b', 'a'])
  })
})

describe('reorder', () => {
  test('mover al principio con posiciones', () => {
    const items = [mk('a', 1024), mk('b', 2048), mk('c', 3072)]
    const result = reorder(items, 'b', 'a', true)
    expect(result.length).toBeGreaterThan(0)
    expect(result[0].item.id).toBe('b')
  })

  test('mover al medio con posiciones', () => {
    const items = [mk('a', 1024), mk('c', 2048), mk('b', 4096)]
    const result = reorder(items, 'b', 'c', true)
    expect(result.length).toBeGreaterThan(0)
    expect(result[0].item.id).toBe('b')
    expect(result[0].position).toBe(1536)
  })

  test('mover al final con posiciones', () => {
    const items = [mk('a', 1024), mk('b', 2048), mk('c', 3072)]
    expect(reorder(items, 'a', 'c', false)).toEqual([{ item: items[0], position: 4096 }])
  })

  test('mover a donde ya está devuelve []', () => {
    const items = [mk('a', 1024), mk('b', 2048), mk('c', 3072)]
    expect(reorder(items, 'b', 'b', true)).toEqual([])
  })

  test('primera vez sin posiciones renumera todo', () => {
    const items = [mk('a'), mk('b'), mk('c')]
    const result = reorder(items, 'c', 'a', true)
    // Debería renumerar toda la lista
    expect(result.length).toBe(3)
  })

  test('colisión de posición renumera', () => {
    const items = [mk('a', 1024), mk('b', 2048), mk('c', 3072)]
    // Mover 'c' justo antes de 'a': positionBetween(null, 1024) = 1024, colisiona con 'a'
    const result = reorder(items, 'c', 'a', true)
    expect(result.length).toBeGreaterThan(0)
  })
})
