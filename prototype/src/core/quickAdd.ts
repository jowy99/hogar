/** Añadir rápido: entiende «2 kg de patatas», «leche x3» o «pan». Lógica pura. */
const UNIT: Record<string, string> = { kg: 'kg', kilo: 'kg', kilos: 'kg', g: 'g', gr: 'g', gramos: 'g', l: 'l', litro: 'l', litros: 'l', ml: 'ml', ud: 'ud', uds: 'ud', unidad: 'ud', unidades: 'ud' }
const cap = (s: string) => s.charAt(0).toLocaleUpperCase('es-ES') + s.slice(1)

export function parseItem(text: string): { name: string; qty: number; unit: string } | null {
  const t = text.trim().replace(/\s+/g, ' ')
  if (!t) return null
  const head = t.match(/^(\d+(?:[.,]\d+)?)\s*([a-záéíóú]+)?\s+(?:de\s+)?(.+)$/i)
  if (head) {
    const qty = Number(head[1].replace(',', '.'))
    const unit = head[2] ? UNIT[head[2].toLowerCase()] : 'ud'
    // Sin unidad conocida, la palabra es parte del nombre: «2 latas de atún».
    if (qty > 0) return unit ? { name: cap(head[3]), qty, unit } : { name: cap(t.replace(/^\S+\s+/, '')), qty, unit: 'ud' }
  }
  const tail = t.match(/^(.+?)\s+x\s?(\d+)$/i)
  if (tail && Number(tail[2]) > 0) return { name: cap(tail[1]), qty: Number(tail[2]), unit: 'ud' }
  return { name: cap(t), qty: 1, unit: 'ud' }
}
