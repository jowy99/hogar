import { expect, it, describe } from 'vitest'
import { interpret } from './interpret'

const ctx = {
  today: '2026-11-24',
  me: 'ana',
  members: [
    { id: 'ana', name: 'Ana' },
    { id: 'leo', name: 'Leo' },
    { id: 'nora', name: 'Nora' },
  ],
  recipes: [
    { id: 'r1', name: 'Tortilla de patatas' },
    { id: 'r2', name: 'Gazpacho andaluz' },
  ],
}

describe('interpret', () => {
  it('Falta leche, el jueves cenamos tortilla y que Leo pasee al perro mañana', () => {
    const res = interpret('Falta leche, el jueves cenamos tortilla y que Leo pasee al perro mañana', ctx)
    expect(res).toMatchObject([
      { kind: 'shopping', text: 'Leche', qty: 1, unit: 'ud' },
      { kind: 'meal', text: 'Tortilla de patatas', date: '2026-11-26', slot: 'cena', recipeId: 'r1' },
      { kind: 'task', text: 'Pasear al perro', date: '2026-11-25', assigneeId: 'leo' },
    ])
    expect(res).toHaveLength(3)
  })

  it('Falta leche, pan y huevos', () => {
    const res = interpret('Falta leche, pan y huevos', ctx)
    expect(res).toMatchObject([
      { kind: 'shopping', text: 'Leche', qty: 1, unit: 'ud' },
      { kind: 'shopping', text: 'Pan', qty: 1, unit: 'ud' },
      { kind: 'shopping', text: 'Huevos', qty: 1, unit: 'ud' },
    ])
    expect(res).toHaveLength(3)
  })

  it('comprar 2 kg de patatas', () => {
    const res = interpret('comprar 2 kg de patatas', ctx)
    expect(res).toMatchObject([
      { kind: 'shopping', text: 'Patatas', qty: 2, unit: 'kg' },
    ])
    expect(res).toHaveLength(1)
  })

  it('3 tomates', () => {
    const res = interpret('3 tomates', ctx)
    expect(res).toMatchObject([
      { kind: 'shopping', text: 'Tomates', qty: 3, unit: 'ud' },
    ])
    expect(res).toHaveLength(1)
  })

  it('1,5 l de leche', () => {
    const res = interpret('1,5 l de leche', ctx)
    expect(res).toMatchObject([
      { kind: 'shopping', text: 'Leche', qty: 1.5, unit: 'l' },
    ])
    expect(res).toHaveLength(1)
  })

  it('mañana comemos gazpacho', () => {
    const res = interpret('mañana comemos gazpacho', ctx)
    expect(res).toMatchObject([
      { kind: 'meal', text: 'Gazpacho andaluz', date: '2026-11-25', slot: 'comida', recipeId: 'r2' },
    ])
    expect(res).toHaveLength(1)
  })

  it('cena pizza el viernes', () => {
    const res = interpret('cena pizza el viernes', ctx)
    expect(res).toMatchObject([
      { kind: 'meal', text: 'Pizza', date: '2026-11-27', slot: 'cena' },
    ])
    expect(res).toHaveLength(1)
  })

  it('limpiar baño y cocina', () => {
    const res = interpret('limpiar baño y cocina', ctx)
    expect(res).toMatchObject([
      { kind: 'task', text: 'Limpiar baño y cocina' },
    ])
    expect(res).toHaveLength(1)
  })

  it('hay que sacar la basura hoy', () => {
    const res = interpret('hay que sacar la basura hoy', ctx)
    expect(res).toMatchObject([
      { kind: 'task', text: 'Sacar la basura', date: '2026-11-24' },
    ])
    expect(res).toHaveLength(1)
  })

  it('llamar al dentista a las 5 de la tarde', () => {
    const res = interpret('llamar al dentista a las 5 de la tarde', ctx)
    expect(res).toMatchObject([
      { kind: 'task', text: 'Llamar al dentista', time: '17:00' },
    ])
    expect(res).toHaveLength(1)
  })

  it('regar las plantas el martes', () => {
    const res = interpret('regar las plantas el martes', ctx)
    expect(res).toMatchObject([
      { kind: 'task', text: 'Regar las plantas', date: '2026-11-24' },
    ])
    expect(res).toHaveLength(1)
  })

  it('regar el lunes a las 9:30', () => {
    const res = interpret('regar el lunes a las 9:30', ctx)
    expect(res).toMatchObject([
      { kind: 'task', text: 'Regar', date: '2026-11-30', time: '09:30' },
    ])
    expect(res).toHaveLength(1)
  })

  it('pasado mañana barrer el patio', () => {
    const res = interpret('pasado mañana barrer el patio', ctx)
    expect(res).toMatchObject([
      { kind: 'task', text: 'Barrer el patio', date: '2026-11-26' },
    ])
    expect(res).toHaveLength(1)
  })

  it('barrer por la mañana', () => {
    const res = interpret('barrer por la mañana', ctx)
    expect(res).toMatchObject([
      { kind: 'task', text: 'Barrer por la mañana', date: '2026-11-24' },
    ])
    expect(res).toHaveLength(1)
  })

  it('el 28 comprar regalo', () => {
    const res = interpret('el 28 comprar regalo', ctx)
    expect(res).toMatchObject([
      { kind: 'shopping', text: 'Regalo', date: '2026-11-28' },
    ])
    expect(res).toHaveLength(1)
  })

  it('el 3 revisar caldera', () => {
    const res = interpret('el 3 revisar caldera', ctx)
    expect(res).toMatchObject([
      { kind: 'task', text: 'Revisar caldera', date: '2026-12-03' },
    ])
    expect(res).toHaveLength(1)
  })

  it('que Nora haga los deberes', () => {
    const res = interpret('que Nora haga los deberes', ctx)
    expect(res).toMatchObject([
      { kind: 'task', text: 'Hacer los deberes', assigneeId: 'nora' },
    ])
    expect(res).toHaveLength(1)
  })

  it('planchar para Leo', () => {
    const res = interpret('planchar para Leo', ctx)
    expect(res).toMatchObject([
      { kind: 'task', text: 'Planchar', assigneeId: 'leo' },
    ])
    expect(res).toHaveLength(1)
  })

  it('cena → []', () => {
    const res = interpret('cena', ctx)
    expect(res).toEqual([])
  })

  it('vacío → []', () => {
    const res = interpret('', ctx)
    expect(res).toEqual([])
  })

  it('solo espacios → []', () => {
    const res = interpret('   ', ctx)
    expect(res).toEqual([])
  })

  it('15 líneas pan → 12 propuestas', () => {
    const lines = Array(15).fill('pan').join('\n')
    const res = interpret(lines, ctx)
    expect(res).toHaveLength(12)
    expect(res[0]).toMatchObject({ kind: 'shopping', text: 'Pan' })
    expect(res[11]).toMatchObject({ kind: 'shopping', text: 'Pan' })
  })

  it('Leo, saca la basura', () => {
    const res = interpret('Leo, saca la basura', ctx)
    expect(res).toMatchObject([{ kind: 'task', text: 'Sacar la basura', date: '2026-11-24', assigneeId: 'leo' }])
    expect(res).toHaveLength(1)
  })

  it('Leo saca la basura mañana', () => {
    const res = interpret('Leo saca la basura mañana', ctx)
    expect(res).toMatchObject([{ kind: 'task', text: 'Sacar la basura', date: '2026-11-25', assigneeId: 'leo' }])
    expect(res).toHaveLength(1)
  })

  it('Leo, friega los platos y Nora, tiende la ropa', () => {
    const res = interpret('Leo, friega los platos y Nora, tiende la ropa', ctx)
    expect(res).toMatchObject([
      { kind: 'task', text: 'Fregar los platos', assigneeId: 'leo' },
      { kind: 'task', text: 'Tender la ropa', assigneeId: 'nora' },
    ])
    expect(res).toHaveLength(2)
  })

  it('falta leche y el viernes pizza', () => {
    const res = interpret('falta leche y el viernes pizza', ctx)
    expect(res).toMatchObject([
      { kind: 'shopping', text: 'Leche' },
      { kind: 'meal', text: 'Pizza', date: '2026-11-27', slot: 'cena' },
    ])
    expect(res).toHaveLength(2)
  })

  it('el viernes tortilla usa la receta', () => {
    expect(interpret('el viernes tortilla', ctx)).toMatchObject([{ kind: 'meal', text: 'Tortilla de patatas', recipeId: 'r1', date: '2026-11-27' }])
  })

  it('el viernes dentista sigue siendo tarea y pizza sola, compra', () => {
    expect(interpret('el viernes dentista', ctx)).toMatchObject([{ kind: 'task', text: 'Dentista', date: '2026-11-27' }])
    expect(interpret('pizza', ctx)).toMatchObject([{ kind: 'shopping', text: 'Pizza' }])
  })

  it('preguntas y saludos no se apuntan', () => {
    for (const t of ['¿Qué tiempo hace?', 'qué cenamos el viernes', 'Hola', 'gracias!', 'cuánto falta para Navidad', 'escribe un poema', 'dime las noticias', 'cuéntame un chiste']) expect(interpret(t, ctx)).toEqual([])
    expect(interpret('que Leo saque la basura', ctx)).toHaveLength(1)
    expect(interpret('Falta queso', ctx)).toHaveLength(1)
  })
})
