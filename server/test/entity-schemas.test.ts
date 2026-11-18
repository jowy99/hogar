import { test } from 'node:test'
import * as assert from 'node:assert/strict'
import { validator } from '../src/schemas.ts'

const uuid1 = 'a1a1a1a1-0000-0000-0000-000000000001'
const uuid2 = 'a1a1a1a1-0000-0000-0000-000000000002'

function expectPass(obj: unknown, desc: string) {
  test(desc, () => {
    const v = validator('task.json')
    assert.ok(v(obj))
  })
}

function expectFail(obj: unknown, desc: string) {
  test(desc, () => {
    const v = validator('task.json')
    assert.equal(v(obj), false)
  })
}

// ── task ──────────────────────────────────────────────

test('task: ejemplo válido completo', () => {
  const v = validator('task.json')
  assert.ok(v({
    title: 'Limpiar cocina',
    date: '2026-11-18',
    assigneeId: uuid1,
    done: false,
    time: '19:30',
    durationMin: 30
  }))
})

test('task: ejemplo válido mínimo', () => {
  const v = validator('task.json')
  assert.ok(v({
    title: 'Tarea',
    date: '2026-11-18',
    assigneeId: uuid1,
    done: true
  }))
})

test('task: propiedad extra falla', () => {
  const v = validator('task.json')
  assert.equal(v({
    title: 'Tarea',
    date: '2026-11-18',
    assigneeId: uuid1,
    done: false,
    hacked: true
  }), false)
})

test('task: campo requerido faltante falla', () => {
  const v = validator('task.json')
  assert.equal(v({
    title: 'Tarea',
    date: '2026-11-18',
    assigneeId: uuid1
  }), false)
})

test('task: tipo incorrecto falla', () => {
  const v = validator('task.json')
  assert.equal(v({
    title: 123,
    date: '2026-11-18',
    assigneeId: uuid1,
    done: false
  }), false)
})

test('task: time inválido falla', () => {
  const v = validator('task.json')
  assert.equal(v({
    title: 'Tarea',
    date: '2026-11-18',
    assigneeId: uuid1,
    done: false,
    time: '25:00'
  }), false)
})

test('task: durationMin: 0 falla', () => {
  const v = validator('task.json')
  assert.equal(v({
    title: 'Tarea',
    date: '2026-11-18',
    assigneeId: uuid1,
    done: false,
    durationMin: 0
  }), false)
})

// ── calendar-event ────────────────────────────────────

test('calendar-event: ejemplo válido completo', () => {
  const v = validator('calendar-event.json')
  assert.ok(v({
    title: 'Reunión',
    date: '2026-11-18',
    start: '10:00',
    end: '11:00',
    ownerId: uuid1,
    audience: {
      household: true,
      roles: ['admin', 'adult'],
      accounts: [],
      excluded: [],
      onlyMe: false
    }
  }))
})

test('calendar-event: ejemplo válido mínimo', () => {
  const v = validator('calendar-event.json')
  assert.ok(v({
    title: 'Evento',
    date: '2026-11-18',
    start: '09:00',
    end: '10:00',
    ownerId: uuid1,
    audience: {
      household: false,
      roles: [],
      accounts: [uuid1],
      excluded: [],
      onlyMe: false
    }
  }))
})

test('calendar-event: propiedad extra falla', () => {
  const v = validator('calendar-event.json')
  assert.equal(v({
    title: 'Evento',
    date: '2026-11-18',
    start: '09:00',
    end: '10:00',
    ownerId: uuid1,
    audience: {
      household: false,
      roles: [],
      accounts: [],
      excluded: [],
      onlyMe: false
    },
    hacked: true
  }), false)
})

test('calendar-event: campo requerido faltante falla', () => {
  const v = validator('calendar-event.json')
  assert.equal(v({
    title: 'Evento',
    date: '2026-11-18',
    start: '09:00',
    end: '10:00',
    ownerId: uuid1
  }), false)
})

test('calendar-event: tipo incorrecto falla', () => {
  const v = validator('calendar-event.json')
  assert.equal(v({
    title: 'Evento',
    date: '2026-11-18',
    start: '09:00',
    end: '10:00',
    ownerId: uuid1,
    audience: 'no-valido'
  }), false)
})

test('calendar-event: audience sin excluded falla', () => {
  const v = validator('calendar-event.json')
  assert.equal(v({
    title: 'Evento',
    date: '2026-11-18',
    start: '09:00',
    end: '10:00',
    ownerId: uuid1,
    audience: {
      household: false,
      roles: [],
      accounts: []
    }
  }), false)
})

// ── recipe ────────────────────────────────────────────

test('recipe: ejemplo válido completo', () => {
  const v = validator('recipe.json')
  assert.ok(v({
    name: 'Tortilla',
    servings: 4,
    minutes: 30,
    ingredients: [
      { name: 'Patata', qty: 3, unit: 'ud' },
      { name: 'Huevo', qty: 6, unit: 'ud' }
    ],
    steps: ['Cortar patatas', 'Freír', 'Mezclar con huevo', 'Cocinar'],
    photoIds: [uuid1]
  }))
})

test('recipe: ejemplo válido mínimo', () => {
  const v = validator('recipe.json')
  assert.ok(v({
    name: 'Agua',
    servings: 1,
    minutes: 0,
    ingredients: [{ name: 'Agua', qty: 1, unit: 'l' }],
    steps: ['Beber'],
    photoIds: []
  }))
})

test('recipe: propiedad extra falla', () => {
  const v = validator('recipe.json')
  assert.equal(v({
    name: 'Tortilla',
    servings: 4,
    minutes: 30,
    ingredients: [{ name: 'Patata', qty: 3, unit: 'ud' }],
    steps: ['Cortar'],
    photoIds: [],
    hacked: true
  }), false)
})

test('recipe: campo requerido faltante falla', () => {
  const v = validator('recipe.json')
  assert.equal(v({
    name: 'Tortilla',
    servings: 4,
    minutes: 30,
    ingredients: [{ name: 'Patata', qty: 3, unit: 'ud' }],
    steps: ['Cortar']
  }), false)
})

test('recipe: tipo incorrecto falla', () => {
  const v = validator('recipe.json')
  assert.equal(v({
    name: 'Tortilla',
    servings: 'cuatro',
    minutes: 30,
    ingredients: [{ name: 'Patata', qty: 3, unit: 'ud' }],
    steps: ['Cortar'],
    photoIds: []
  }), false)
})

test('recipe: ingrediente con qty: -1 falla', () => {
  const v = validator('recipe.json')
  assert.equal(v({
    name: 'Tortilla',
    servings: 4,
    minutes: 30,
    ingredients: [{ name: 'Patata', qty: -1, unit: 'ud' }],
    steps: ['Cortar'],
    photoIds: []
  }), false)
})

test('recipe: 21 photoIds falla', () => {
  const v = validator('recipe.json')
  const ids = Array.from({ length: 21 }, (_, i) =>
    `a1a1a1a1-0000-0000-0000-00000000000${i < 9 ? '0' + i : i}`
  )
  assert.equal(v({
    name: 'Tortilla',
    servings: 4,
    minutes: 30,
    ingredients: [{ name: 'Patata', qty: 3, unit: 'ud' }],
    steps: ['Cortar'],
    photoIds: ids
  }), false)
})

// ── shopping-item ─────────────────────────────────────

test('shopping-item: ejemplo válido completo', () => {
  const v = validator('shopping-item.json')
  assert.ok(v({
    name: 'Leche',
    qty: 2,
    unit: 'l',
    purchased: false,
    source: 'manual',
    review: 'Sin grasa'
  }))
})

test('shopping-item: ejemplo válido mínimo', () => {
  const v = validator('shopping-item.json')
  assert.ok(v({
    name: 'Sal',
    qty: 1,
    unit: 'paq',
    purchased: true,
    source: 'menu'
  }))
})

test('shopping-item: propiedad extra falla', () => {
  const v = validator('shopping-item.json')
  assert.equal(v({
    name: 'Sal',
    qty: 1,
    unit: 'paq',
    purchased: true,
    source: 'menu',
    hacked: true
  }), false)
})

test('shopping-item: campo requerido faltante falla', () => {
  const v = validator('shopping-item.json')
  assert.equal(v({
    name: 'Sal',
    qty: 1,
    unit: 'paq',
    purchased: true
  }), false)
})

test('shopping-item: tipo incorrecto falla', () => {
  const v = validator('shopping-item.json')
  assert.equal(v({
    name: 'Sal',
    qty: 'mucho',
    unit: 'paq',
    purchased: true,
    source: 'menu'
  }), false)
})

test('shopping-item: source: ia falla', () => {
  const v = validator('shopping-item.json')
  assert.equal(v({
    name: 'Sal',
    qty: 1,
    unit: 'paq',
    purchased: true,
    source: 'ia'
  }), false)
})

// ── meal-entity ───────────────────────────────────────

test('meal-entity: ejemplo válido completo', () => {
  const v = validator('meal-entity.json')
  assert.ok(v({
    date: '2026-11-18',
    slot: 'comida',
    title: 'Tortilla',
    servings: 4,
    recipeId: uuid1,
    kind: 'cocinar',
    dessertRecipeId: uuid2,
    attendees: [uuid1, uuid2]
  }))
})

test('meal-entity: ejemplo válido mínimo', () => {
  const v = validator('meal-entity.json')
  assert.ok(v({
    date: '2026-11-18',
    slot: 'cena',
    title: 'Sopa',
    servings: 2
  }))
})

test('meal-entity: propiedad extra falla', () => {
  const v = validator('meal-entity.json')
  assert.equal(v({
    date: '2026-11-18',
    slot: 'comida',
    title: 'Tortilla',
    servings: 4,
    hacked: true
  }), false)
})

test('meal-entity: campo requerido faltante falla', () => {
  const v = validator('meal-entity.json')
  assert.equal(v({
    date: '2026-11-18',
    slot: 'comida',
    title: 'Tortilla'
  }), false)
})

test('meal-entity: tipo incorrecto falla', () => {
  const v = validator('meal-entity.json')
  assert.equal(v({
    date: '2026-11-18',
    slot: 'comida',
    title: 'Tortilla',
    servings: 'cuatro'
  }), false)
})

test('meal-entity: slot: desayuno falla', () => {
  const v = validator('meal-entity.json')
  assert.equal(v({
    date: '2026-11-18',
    slot: 'desayuno',
    title: 'Cereal',
    servings: 1
  }), false)
})
