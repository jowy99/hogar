import { describe, it, expect, vi } from 'vitest'
import { singleFlight } from './singleFlight'

/** Drena el microtask queue para que los .then() de singleFlight se ejecuten. */
async function flush(): Promise<void> {
  await Promise.resolve()
  await Promise.resolve()
}

describe('singleFlight', () => {
  it('(a) sin nada en marcha, llama a run una vez', async () => {
    const run = vi.fn(() => Promise.resolve())
    const pending = vi.fn(() => false)
    const flight = singleFlight(run, pending)
    await flight()
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('(b) dos llamadas a la vez sin trabajo pendiente: run una sola vez', async () => {
    let resolveInner: () => void
    const inner = new Promise<void>((r) => { resolveInner = r })
    const run = vi.fn(() => inner)
    const pending = vi.fn(() => false)
    const flight = singleFlight(run, pending)
    void flight()
    void flight()
    expect(run).toHaveBeenCalledTimes(1)
    resolveInner!()
    await inner
  })

  it('(c) segunda llamada con trabajo pendiente: run dos veces, la segunda después de acabar la primera', async () => {
    let resolveInner: () => void
    const inner = new Promise<void>((r) => { resolveInner = r })
    let secondDone = false
    const run = vi.fn((): Promise<void> => {
      if (run.mock.calls.length === 2) secondDone = true
      return inner
    })
    let setPending: () => void
    const pending = vi.fn(() => !!setPending)
    const flight = singleFlight(run, pending)
    void flight()
    void flight()
    expect(run).toHaveBeenCalledTimes(1)
    setPending = () => {}
    resolveInner!()
    await inner
    await flush()
    expect(run).toHaveBeenCalledTimes(2)
    expect(secondDone).toBe(true)
  })

  it('(d) tres llamadas a la vez con trabajo pendiente: run dos veces, no tres', async () => {
    let resolveInner1: () => void
    let resolveInner2: () => void
    const inner1 = new Promise<void>((r) => { resolveInner1 = r })
    const inner2 = new Promise<void>((r) => { resolveInner2 = r })
    const run = vi.fn((): Promise<void> =>
      run.mock.calls.length === 1 ? inner1 : inner2
    )
    let setPending: () => void
    const pending = vi.fn(() => !!setPending)
    const flight = singleFlight(run, pending)
    void flight()
    void flight()
    void flight()
    expect(run).toHaveBeenCalledTimes(1)
    setPending = () => {}
    resolveInner1!()
    await inner1
    await flush()
    expect(run).toHaveBeenCalledTimes(2)
    resolveInner2!()
    await inner2
    await flush()
    expect(run).toHaveBeenCalledTimes(2)
  })

  it('(e) si el trabajo sigue pendiente siempre, no entra en bucle: run dos veces', async () => {
    let resolveInner: () => void
    const inner = new Promise<void>((r) => { resolveInner = r })
    let secondDone = false
    const run = vi.fn((): Promise<void> => {
      if (run.mock.calls.length === 2) secondDone = true
      return inner
    })
    const pending = vi.fn(() => true)
    const flight = singleFlight(run, pending)
    void flight()
    void flight()
    expect(run).toHaveBeenCalledTimes(1)
    resolveInner!()
    await inner
    await flush()
    expect(run).toHaveBeenCalledTimes(2)
    expect(secondDone).toBe(true)
  })
})
