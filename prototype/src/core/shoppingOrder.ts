import type { ShoppingItem } from './model'
import { moveInList, positionBetween } from './listMove'

/** Orden estable: primero los con `position` de menor a mayor, luego el resto en su orden. */
export function sortShopping(items: ShoppingItem[]): ShoppingItem[] {
  const withPos = items.filter((i) => i.position != null)
  const withoutPos = items.filter((i) => i.position == null)
  withPos.sort((a, b) => a.position! - b.position!)
  return [...withPos, ...withoutPos]
}

/**
 * Reordena `items` (ya ordenados) moviendo `id` antes/después de `target`.
 * Devuelve solo los artículos cuyo `position` cambia.
 */
export function reorder(items: ShoppingItem[], id: string, target: string, before: boolean): { item: ShoppingItem; position: number }[] {
  const moved = moveInList(items, (i) => i.id, id, target, before)
  if (moved === items) return []

  const item = moved.find((i) => i.id === id)
  if (!item) return []

  const idx = moved.indexOf(item)
  const prevPos = idx > 0 ? moved[idx - 1].position ?? null : null
  const nextPos = idx < moved.length - 1 ? moved[idx + 1].position ?? null : null
  const newPos = positionBetween(prevPos, nextPos)

  // Si newPos colisiona con un vecino, o algún elemento no tiene posición, renumera todo.
  const hasCollision = (newPos === prevPos || newPos === nextPos)
  const anyMissing = moved.some((i) => i.position == null)
  if (hasCollision || anyMissing) {
    return renumber(moved)
  }

  // Solo el movido cambia de posición.
  if (item.position === newPos) return []
  return [{ item, position: newPos }]
}

function renumber(list: ShoppingItem[]): { item: ShoppingItem; position: number }[] {
  const result: { item: ShoppingItem; position: number }[] = []
  for (let i = 0; i < list.length; i++) {
    const pos = (i + 1) * 1024
    if (list[i].position !== pos) {
      result.push({ item: list[i], position: pos })
    }
  }
  return result
}
