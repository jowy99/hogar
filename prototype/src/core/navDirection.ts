/** Cómo se anima el paso entre dos direcciones de la app (#seccion/detalle…). */
export type NavDirection = 'push' | 'pop' | 'tab' | 'none'

const parts = (hash: string) => {
  const p = hash.replace(/^#/, '').split('/').filter(Boolean)
  return p.length ? p : ['hoy']
}

export function navDirection(from: string, to: string): NavDirection {
  const a = parts(from), b = parts(to)
  if (a.join('/') === b.join('/')) return 'none'
  if (a[0] !== b[0]) return 'tab'
  return b.length > a.length ? 'push' : b.length < a.length ? 'pop' : 'tab'
}
