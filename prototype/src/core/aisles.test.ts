import { describe, expect, it } from 'vitest'
import { aisleOf, groupByAisle } from './aisles'

describe('aisleOf', () => {
  it('«Detergente lavavajillas» → limpieza', () => {
    expect(aisleOf('Detergente lavavajillas')).toBe('limpieza')
  })

  it('«Leche» → frescos', () => {
    expect(aisleOf('Leche')).toBe('frescos')
  })

  it('«Leche de avena» → bebidas (antes que frescos)', () => {
    expect(aisleOf('Leche de avena')).toBe('bebidas')
  })

  it('«Tomate frito» → despensa (antes que fruta)', () => {
    expect(aisleOf('Tomate frito')).toBe('despensa')
  })

  it('«Tomates» → fruta', () => {
    expect(aisleOf('Tomates')).toBe('fruta')
  })

  it('«Pan» → frescos', () => {
    expect(aisleOf('Pan')).toBe('frescos')
  })

  it('«Panceta» → otros (no casa con «pan»)', () => {
    expect(aisleOf('Panceta')).toBe('otros')
  })

  it('«Café molido» → bebidas', () => {
    expect(aisleOf('Café molido')).toBe('bebidas')
  })

  it('«Pilas» → otros', () => {
    expect(aisleOf('Pilas')).toBe('otros')
  })

  it('«Agua mineral» → bebidas', () => {
    expect(aisleOf('Agua mineral')).toBe('bebidas')
  })

  it('«Helado de chocolate» → congelados', () => {
    expect(aisleOf('Helado de chocolate')).toBe('congelados')
  })

  it('«Yogur griego» → frescos', () => {
    expect(aisleOf('Yogur griego')).toBe('frescos')
  })

  it('«Arroz integral» → despensa', () => {
    expect(aisleOf('Arroz integral')).toBe('despensa')
  })

  it('«Papel higienico» → limpieza (sin tilde en input)', () => {
    expect(aisleOf('Papel higienico')).toBe('limpieza')
  })

  it('«PAPETA» → otros (sin tildes, mayúsculas)', () => {
    expect(aisleOf('PAPETA')).toBe('otros')
  })

  it('«Zanahorias» → fruta (plurales)', () => {
    expect(aisleOf('Zanahorias')).toBe('fruta')
  })
})

describe('groupByAisle', () => {
  it('agrupa correctamente y separa comprado/no comprado', () => {
    const items = [
      { name: 'Leche', purchased: true },
      { name: 'Detergente', purchased: false },
      { name: 'Tomates', purchased: false },
      { name: 'Yogur', purchased: false },
    ]

    const result = groupByAisle(items)

    expect(result).toHaveLength(3)

    // Frutas y verduras — solo Tomates (no comprado)
    expect(result[0].aisle).toBe('fruta')
    expect(result[0].label).toBe('Frutas y verduras')
    expect(result[0].items).toHaveLength(1)
    expect(result[0].items[0].name).toBe('Tomates')

    // Frescos — Yogur (no comprado), Leche (comprado)
    expect(result[1].aisle).toBe('frescos')
    expect(result[1].label).toBe('Frescos')
    expect(result[1].items).toHaveLength(2)
    expect(result[1].items[0].name).toBe('Yogur')
    expect(result[1].items[0].purchased).toBe(false)
    expect(result[1].items[1].name).toBe('Leche')
    expect(result[1].items[1].purchased).toBe(true)

    // Limpieza y hogar — solo Detergente (no comprado)
    expect(result[2].aisle).toBe('limpieza')
    expect(result[2].label).toBe('Limpieza y hogar')
    expect(result[2].items).toHaveLength(1)
    expect(result[2].items[0].name).toBe('Detergente')
  })

  it('no muta la entrada', () => {
    const items = [
      { name: 'Manzana', purchased: false },
      { name: 'Leche', purchased: true },
    ]
    const original = JSON.stringify(items)

    groupByAisle(items)

    expect(JSON.stringify(items)).toBe(original)
  })

  it('conserva el orden de entrada dentro de cada subgrupo', () => {
    const items = [
      { name: 'Manzana', purchased: false },
      { name: 'Plátano', purchased: false },
      { name: 'Naranja', purchased: false },
    ]

    const result = groupByAisle(items)

    expect(result[0].items.map(i => i.name)).toEqual(['Manzana', 'Plátano', 'Naranja'])
  })

  it('omite grupos vacíos', () => {
    const items = [
      { name: 'Manzana', purchased: false },
      { name: 'Plátano', purchased: true },
    ]

    const result = groupByAisle(items)

    // Solo fruta aparece; los demás grupos se omiten
    expect(result).toHaveLength(1)
    expect(result[0].aisle).toBe('fruta')
  })

  it('producto sin categoría va a otros', () => {
    const items = [
      { name: 'Pilas AA', purchased: false },
      { name: 'Sal', purchased: false },
    ]

    const result = groupByAisle(items)

    expect(result).toHaveLength(2)
    expect(result[0].aisle).toBe('despensa')
    expect(result[0].items[0].name).toBe('Sal')
    expect(result[1].aisle).toBe('otros')
    expect(result[1].items[0].name).toBe('Pilas AA')
  })

  it('entrada vacía → resultado vacío', () => {
    expect(groupByAisle([])).toEqual([])
  })

  it('«Guisantes congelados» → congelados', () => {
    expect(aisleOf('Guisantes congelados')).toBe('congelados')
  })

  it('«Pizza congelada» → congelados (prefijo congelad-)', () => {
    expect(aisleOf('Pizza congelada')).toBe('congelados')
  })

  it('«Limones» → fruta (plurales en -es)', () => {
    expect(aisleOf('Limones')).toBe('fruta')
  })

  it('«Melocotones» → fruta (melocoton +es)', () => {
    expect(aisleOf('Melocotones')).toBe('fruta')
  })

  it('«Pasta de dientes» → limpieza (frase larga antes que despensa)', () => {
    expect(aisleOf('Pasta de dientes')).toBe('limpieza')
  })

  it('«Pasta» → despensa', () => {
    expect(aisleOf('Pasta')).toBe('despensa')
  })

  it('«Champu» → limpieza', () => {
    expect(aisleOf('Champu')).toBe('limpieza')
  })

  it('«Desodorante» → limpieza', () => {
    expect(aisleOf('Desodorante')).toBe('limpieza')
  })

  it('«Kiwi» → fruta', () => {
    expect(aisleOf('Kiwi')).toBe('fruta')
  })
})

describe('groupByAisle', () => {
  it('devuelve los mismos objetos de entrada (identity)', () => {
    const item1 = { name: 'Manzana', purchased: false }
    const item2 = { name: 'Leche', purchased: true }
    const items = [item1, item2]

    const result = groupByAisle(items)

    // El primer grupo es fruta, el primer item es item1
    expect(result[0].aisle).toBe('fruta')
    expect(result[0].items[0]).toBe(item1)
    expect(result[0].items[0]).toBe(item1)
  })
})
