/** Mueve `id` antes o después de `target` en una lista. Devuelve la misma lista si no cambia nada. */
export function moveInList<T>(list: T[], keyOf: (t: T) => string, id: string, target: string, before: boolean): T[] {
  const item = list.find((x) => keyOf(x) === id)
  if (!item || id === target) return list
  const rest = list.filter((x) => keyOf(x) !== id)
  const at = rest.findIndex((x) => keyOf(x) === target)
  if (at < 0) return list
  const next = [...rest.slice(0, before ? at : at + 1), item, ...rest.slice(before ? at : at + 1)]
  return next.every((x, i) => x === list[i]) ? list : next
}

/** Posición entre dos vecinos sin renumerar la lista; null = sin vecino por ese lado. */
export function positionBetween(prev: number | null, next: number | null): number {
  if (prev === null && next === null) return 1024
  if (prev === null) return next! - 1024
  if (next === null) return prev + 1024
  return (prev + next) / 2
}
