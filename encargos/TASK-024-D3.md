# TASK-024 (D3) · Ordenar la compra arrastrando

Archivos: `prototype/src/screens/CompraScreen.tsx` (líneas 1-125) y `prototype/src/state/store.ts` (solo añadir una función), `prototype/src/core/shoppingOrder.ts` (nuevo) y su prueba.

1. `core/shoppingOrder.ts`:
   - `sortShopping(items: ShoppingItem[]): ShoppingItem[]` — orden estable: primero los que tienen `position` de menor a mayor; después el resto en su orden.
   - `reorder(items: ShoppingItem[], id: string, target: string, before: boolean): { item: ShoppingItem; position: number }[]` — `items` ya ordenados. Usa `moveInList` y `positionBetween` de `../ui/drag/useDragZone`. Si no cambia nada → `[]`. Si algún elemento no tiene `position`, o `positionBetween` da un valor igual al de un vecino, renumera toda la lista en pasos de 1024 y devuelve solo los que cambian; si no, devuelve solo el movido.
   Prueba `core/shoppingOrder.test.ts`: orden con y sin posición; mover al principio, al medio y al final con posiciones; primera vez sin posiciones renumera todo; mover a donde ya está → `[]`.
   IMPORTANTE: para que las pruebas no carguen CSS, si importar `../ui/drag/useDragZone` falla en vitest, mueve `moveInList` y `positionBetween` a `core/listMove.ts` y reexpórtalas desde `useDragZone.ts`.
2. `store.ts`: `export const updateShoppingItem = (i: ShoppingItem, patch: Partial<ShoppingItem>) => run(() => saveUpdate('shoppingItem', i, patch))`.
3. `CompraScreen.tsx`:
   - `porComprar = sortShopping(s.shopping.filter((i) => !i.purchased))`.
   - zona: `const zone = useDragZone<HTMLDivElement>(({ id, target, before }) => { … })` con `ref={zone}` en un `<div>` que envuelve las listas de «por comprar». Si `target` empieza por `aisle:` → `updateShoppingItem(item, { aisle })` si cambia; si no, es el id de otro artículo: aplica `reorder(porComprar, …)`; y en modo pasillos, si el artículo destino está en otro pasillo, incluye también ese `aisle` en el cambio del artículo movido.
   - `itemRow`: si no está comprado, `drag={`item:${item.id}`} drop={item.id} accept="item"`.
   - En modo pasillos, `GroupedSection … drop={`aisle:${g.aisle}`} accept="item"`. (Si `GroupedSection` aún no tiene esas props, añádelas: `data-drop` y `data-accept` en la `<section>`.)
   - Alternativa sin arrastrar, en `menuItems` de los no comprados, antes de «Borrar»: «Subir» y «Bajar» (icono `arrow`), que usan `reorder` con el vecino anterior o siguiente; no salen en el primero o el último.

Comprueba con `npm --prefix prototype run check`. Si una prueba del encargo falla, corrige el código, nunca la aserción. Resume en 4 líneas.
