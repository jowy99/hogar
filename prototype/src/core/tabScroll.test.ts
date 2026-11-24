import { describe, expect, it } from 'vitest'
import { nextTabScroll, type TabScroll } from './tabScroll'

const s = (y: number, acc = 0, min = false): TabScroll => ({ y, acc, min })

describe('nextTabScroll', () => {
  it('bajar 40 px desde 100 encoge', () => {
    const prev = s(100)
    const after = nextTabScroll(prev, 140, 500)
    expect(after.min).toBe(true)
    expect(after.y).toBe(140)
  })

  it('bajar 20 no encoge', () => {
    const prev = s(100)
    const after = nextTabScroll(prev, 120, 500)
    expect(after.min).toBe(false)
    expect(after.acc).toBe(20)
  })

  it('subir 16 expande', () => {
    const prev = s(140, 40, true)
    const after = nextTabScroll(prev, 124, 500)
    expect(after.min).toBe(false)
  })

  it('subir 10 tras encoger no expande', () => {
    const prev = s(140, 40, true)
    const after = nextTabScroll(prev, 130, 500)
    expect(after.min).toBe(true)
  })

  it('llegar a y=10 expande', () => {
    const prev = s(140, 40, true)
    const after = nextTabScroll(prev, 10, 500)
    expect(after.min).toBe(false)
  })

  it('con maxY 200 nunca encoge', () => {
    const prev = s(0)
    const after = nextTabScroll(prev, 200, 200)
    expect(after.min).toBe(false)
  })

  it('rebote por debajo del final no expande', () => {
    const prev = s(100)
    const first = nextTabScroll(prev, 250, 400)
    expect(first.min).toBe(true)
    const second = nextTabScroll(first, 400, 400)
    expect(second.min).toBe(true)
  })
})
