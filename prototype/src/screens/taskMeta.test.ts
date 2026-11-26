import { describe, it, expect } from 'vitest'
import { createElement, Fragment } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { metaLine } from './taskMeta'
import { addDays, TODAY } from '../state/dates'

const html = (n: ReturnType<typeof metaLine>) => renderToStaticMarkup(createElement(Fragment, null, n))

describe('metaLine', () => {
  it('atrasada: día y hora en rojo, duración en gris', () => {
    const out = html(metaLine(addDays(TODAY, -3), false, true, '18:00', ['20 min']))
    expect(out).toMatch(/^<span class="danger-text">Atrasada · .+ · 18:00<\/span> · 20 min$/)
  })

  it('hoy: texto igual que antes, sin rojo', () => {
    expect(metaLine(TODAY, false, true, '10:00', ['45 min'])).toBe('Hoy · 10:00 · 45 min')
  })

  it('atrasada pero hecha, o sin fecha visible: sin rojo', () => {
    expect(html(metaLine(addDays(TODAY, -3), true, true, undefined, ['20 min']))).not.toContain('danger-text')
    expect(metaLine(addDays(TODAY, -3), false, false, '18:00', ['20 min', 'Rutina'])).toBe('18:00 · 20 min · Rutina')
  })
})
