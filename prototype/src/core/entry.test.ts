import { describe, expect, it } from 'vitest'
import { decideEntry, suggestUsername, usernameShape } from './entry'
import type { EntryInput, EntryHousehold } from './entry'

/* ── helpers ─────────────────────────────────────────────────────── */

function fakeMe(overrides?: Partial<EntryInput['me']>): EntryInput['me'] {
  return { username: 'ana', ageBand: 'adult', askHousehold: false, households: [] as EntryHousehold[], ...overrides }
}

/* ── decideEntry ─────────────────────────────────────────────────── */

describe('decideEntry', () => {
  it('sin red con hogar guardado → enter', () => {
    const active: EntryHousehold = { id: 'a', name: 'Casa', role: 'admin' }
    expect(decideEntry({ me: null, active, chosen: false, invited: false })).toEqual({ step: 'enter', household: active })
  })

  it('sin red sin hogar → offline', () => {
    expect(decideEntry({ me: null, active: null, chosen: false, invited: false })).toEqual({ step: 'offline' })
  })

  it('sin username → account', () => {
    expect(decideEntry({ me: fakeMe({ username: null }), active: null, chosen: false, invited: false })).toEqual({ step: 'account' })
  })

  it('sin ageBand → account', () => {
    expect(decideEntry({ me: fakeMe({ ageBand: null }), active: null, chosen: false, invited: false })).toEqual({ step: 'account' })
  })

  it('0 hogares → setup', () => {
    expect(decideEntry({ me: fakeMe({ households: [] }), active: null, chosen: false, invited: false })).toEqual({ step: 'setup' })
  })

  it('1 hogar → enter aunque askHousehold sea true', () => {
    const h: EntryHousehold = { id: 'h1', name: 'Casa', role: 'admin' }
    expect(decideEntry({ me: fakeMe({ households: [h], askHousehold: true }), active: null, chosen: false, invited: false })).toEqual({ step: 'enter', household: h })
  })

  it('enlace de invitación con hogares → setup', () => {
    const h: EntryHousehold = { id: 'h1', name: 'Casa', role: 'admin' }
    expect(decideEntry({ me: fakeMe({ households: [h] }), active: null, chosen: false, invited: true })).toEqual({ step: 'setup' })
  })

  it('enlace sin username → account (primero la cuenta)', () => {
    expect(decideEntry({ me: fakeMe({ username: null }), active: null, chosen: false, invited: true })).toEqual({ step: 'account' })
  })

  it('2 hogares sin elegir → choose', () => {
    const h1: EntryHousehold = { id: 'h1', name: 'Casa A', role: 'admin' }
    const h2: EntryHousehold = { id: 'h2', name: 'Casa B', role: 'adult' }
    expect(decideEntry({ me: fakeMe({ households: [h1, h2] }), active: null, chosen: false, invited: false })).toEqual({ step: 'choose', households: [h1, h2] })
  })

  it('2 hogares con chosen y activo válido → enter con el nombre y rol del servidor (no los guardados)', () => {
    const h1: EntryHousehold = { id: 'h1', name: 'Casa A', role: 'admin' }
    const h2: EntryHousehold = { id: 'h2', name: 'Casa B', role: 'adult' }
    const active: EntryHousehold = { id: 'h1', name: 'Casa A (viejo)', role: 'minor' } // datos guardados, distintos del servidor
    const input: EntryInput = {
      me: fakeMe({ households: [h1, h2] }),
      active, // hogar guardado con nombre/rol distintos
      chosen: true,
      invited: false,
    }
    // El resultado debe usar h1 y h2 (del servidor), no active (guardado)
    expect(decideEntry(input)).toEqual({ step: 'enter', household: h1 })
  })

  it('2 hogares con askHousehold: false y activo → enter', () => {
    const h1: EntryHousehold = { id: 'h1', name: 'Casa A', role: 'admin' }
    const h2: EntryHousehold = { id: 'h2', name: 'Casa B', role: 'adult' }
    const active: EntryHousehold = { id: 'h1', name: 'Casa A', role: 'admin' }
    expect(decideEntry({ me: fakeMe({ households: [h1, h2], askHousehold: false }), active, chosen: false, invited: false })).toEqual({ step: 'enter', household: active })
  })

  it('activo del que ya no es miembro → choose', () => {
    const h1: EntryHousehold = { id: 'h1', name: 'Casa A', role: 'admin' }
    const h2: EntryHousehold = { id: 'h2', name: 'Casa B', role: 'adult' }
    const active: EntryHousehold = { id: 'h99', name: 'Otra', role: 'admin' } // no coincide con ningún hogar del servidor
    expect(decideEntry({ me: fakeMe({ households: [h1, h2] }), active, chosen: false, invited: false })).toEqual({ step: 'choose', households: [h1, h2] })
  })

  it('2 hogares con askHousehold: false sin activo → choose', () => {
    const h1: EntryHousehold = { id: 'h1', name: 'Casa A', role: 'admin' }
    const h2: EntryHousehold = { id: 'h2', name: 'Casa B', role: 'adult' }
    expect(decideEntry({ me: fakeMe({ households: [h1, h2], askHousehold: false }), active: null, chosen: false, invited: false })).toEqual({ step: 'choose', households: [h1, h2] })
  })
})

/* ── suggestUsername ─────────────────────────────────────────────── */

describe('suggestUsername', () => {
  it('«María José Pérez» → «maria_jose»', () => {
    expect(suggestUsername('María José Pérez')).toBe('maria_jose')
  })

  it('«Ana» → «ana»', () => {
    expect(suggestUsername('Ana')).toBe('ana')
  })

  it('«Íñigo» → «inigo»', () => {
    expect(suggestUsername('Íñigo')).toBe('inigo')
  })

  it('«Jo» → «jo_casa»', () => {
    expect(suggestUsername('Jo')).toBe('jo_casa')
  })

  it('«  » → «»', () => {
    expect(suggestUsername('  ')).toBe('')
  })

  it('«123 Leo» → «leo»', () => {
    expect(suggestUsername('123 Leo')).toBe('leo')
  })

  it('todo resultado no vacío cumple usernameShape', () => {
    const inputs = ['María José Pérez', 'Ana', 'Íñigo', 'Jo', '  ', '123 Leo', 'A', 'X', 'a b c d e f g', 'ñandú', 'Élève', 'Ürümqi']
    for (const name of inputs) {
      const result = suggestUsername(name)
      if (result !== '') {
        expect(usernameShape(result)).toBe(true)
      }
    }
  })
})
