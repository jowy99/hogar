const PLURAL: Record<string, string> = { unidad: 'unidades', cucharada: 'cucharadas', diente: 'dientes', pizca: 'pizcas', barra: 'barras', botella: 'botellas' }
const fmt = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 })

/** Cantidad legible: 2000 g → 2 kg, 1500 ml → 1,5 l, 2 unidad → 2 unidades. */
export function formatAmount(i: { qty: number; unit: string }): string {
  if (i.unit === 'g' && i.qty >= 1000) return `${fmt.format(i.qty / 1000)} kg`
  if (i.unit === 'ml' && i.qty >= 1000) return `${fmt.format(i.qty / 1000)} l`
  const unit = i.qty !== 1 && PLURAL[i.unit] ? PLURAL[i.unit] : i.unit
  return `${fmt.format(i.qty)} ${unit}`
}
