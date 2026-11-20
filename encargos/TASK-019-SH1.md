# TASK-019 (SH1) · Compra: duplicados del menú y código muerto

Cambia SOLO `prototype/src/core/shopping.ts` y añade pruebas al final de `prototype/src/core/shopping.test.ts` (no cambies las que ya hay). Lee solo `shopping.ts` (líneas 49-150 y 150-245) y las 5 primeras líneas de `shopping.test.ts`.

## Problema
En `mergeShoppingList`, `itemByKey.set(key, item)` se queda solo con el último artículo de cada clave. Si la lista tiene dos artículos de menú con la misma clave (pasa cuando dos dispositivos aplican la compra prevista a la vez), el otro nunca se actualiza ni se borra.

## Cambios en `mergeShoppingList`
1. Borra `manualKeys` (se crea y no se lee nunca): el `if (item.source === 'manual')` queda vacío; cámbialo por `if (item.source === 'manual') continue;` y deja el resto del cuerpo como estaba.
2. Al llenar `itemByKey`, con claves repetidas:
   ```ts
   const duplicates: ShoppingItem[] = [];
   for (const { key, item } of menuItems) {
     const kept = itemByKey.get(key);
     if (!kept) { itemByKey.set(key, item); continue; }
     // Se queda uno sin comprar si lo hay; el otro sobra si no está comprado.
     const [keep, extra] = kept.purchased && !item.purchased ? [item, kept] : [kept, item];
     itemByKey.set(key, keep);
     if (!extra.purchased) duplicates.push(extra);
   }
   ```
   y, justo antes del `return`, `remove.push(...duplicates);`.

## Cambios en `planShopping`
3. `baseUnits` del tipo `Accum` siempre tiene un solo elemento (la clave ya incluye la unidad base). Quita `baseUnits` del tipo, de la creación y el `existing.baseUnits.add(baseUnit)`, y en la condición `acc.hasNonMeasurable && acc.baseUnits.size === 1 && (...)` quita `acc.baseUnits.size === 1 && `.

## Pruebas nuevas (al final de `shopping.test.ts`, en un `describe('mergeShoppingList: duplicados', …)`)
Usa artículos `ShoppingItem` con `{ id, name: 'Sal', qty: 10, unit: 'g', purchased, source: 'menu', version: 1 }` y una necesidad `{ key: 'sal|g', name: 'Sal', qty: 10, unit: 'g', review: null }`.
1. Dos sin comprar (`a`, `b`) → `remove` contiene exactamente uno de los dos y `create` está vacío.
2. `a` comprado y `b` sin comprar → `remove` está vacío (se queda `b`; `a` comprado no se toca).
3. Dos sin comprar y ninguna necesidad → `remove` tiene los dos.

## Comprobar
`npm --prefix prototype exec -- vitest run src/core/shopping.test.ts` y `npm --prefix prototype run check`. Si una prueba falla, corrige el código, nunca la aserción. Resume en 5 líneas y copia la línea «Tests».
