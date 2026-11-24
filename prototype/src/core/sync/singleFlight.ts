/** Una ejecución a la vez. Quien llama con otra en marcha espera a que acabe y, si queda trabajo, lanza una más (solo una). */
export function singleFlight(run: () => Promise<void>, pending: () => boolean): () => Promise<void> {
  let current: Promise<void> | null = null
  const start = (): Promise<void> => (current ??= run().finally(() => { current = null }))
  return () => (current ? current.then(() => (pending() ? start() : undefined)) : start())
}
