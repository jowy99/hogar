# TASK-020 (U7) · Compra: explicar los cambios del menú

UN archivo: `prototype/src/screens/CompraScreen.tsx` (lee solo líneas 1-115).

Sustituye el `<span>` del Banner («El menú ha cambiado y hay N cambios…») por `<span>{planSummary(plan)}</span>` y añade fuera del componente:
```tsx
const cuenta = (n: number, uno: string, varios: string) => (n > 0 ? `${n} ${n === 1 ? uno : varios}` : '')

/** «Según el menú: 18 para añadir (Arroz, Pollo, Tomate…), 4 cambian de cantidad y 2 ya no hacen falta.» */
function planSummary(plan: ReturnType<typeof shoppingPlanOf>): string {
  const cap = (t: string) => t.charAt(0).toLocaleUpperCase('es-ES') + t.slice(1)
  const names = plan.create.slice(0, 3).map((i) => cap(i.name)).join(', ')
  const add = cuenta(plan.create.length, 'para añadir', 'para añadir')
  const parts = [
    add && `${add} (${names}${plan.create.length > 3 ? '…' : ''})`,
    cuenta(plan.update.length, 'cambia de cantidad', 'cambian de cantidad'),
    cuenta(plan.remove.length, 'ya no hace falta', 'ya no hacen falta'),
  ].filter(Boolean)
  return `Según el menú: ${new Intl.ListFormat('es', { type: 'conjunction' }).format(parts as string[])}.`
}
```
No cambies nada más. Comprueba con `npm --prefix prototype run check`. Resume en 3 líneas.
