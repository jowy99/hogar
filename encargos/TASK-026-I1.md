# TASK-026 (I1) · Intérprete local de frases
FILES: prototype/src/core/interpret.ts prototype/src/core/interpret.test.ts
E2E: teclado
COMMIT: feat(pedir): intérprete local de frases sencillas
PATCH:
PRE:

REQ-24. Función pura, sin React, sin DOM, sin red y sin `Date` en hora local (usa `Date.UTC` o cadenas `YYYY-MM-DD`). Sin git, documentos ni imágenes. Si una prueba falla, corrige el código, nunca la aserción. Puedes usar `parseItem` de `./quickAdd`.

1. `core/interpret.ts`:
```ts
export type ProposalKind = 'shopping' | 'task' | 'meal'
export interface Proposal { id: string; kind: ProposalKind; text: string; qty: number; unit: string; date: string; time?: string; assigneeId: string; slot: 'comida' | 'cena'; recipeId?: string }
export interface InterpretContext { today: string; me: string; members: { id: string; name: string }[]; recipes: { id: string; name: string }[] }
export function interpret(text: string, ctx: InterpretContext): Proposal[]
```
Valores por defecto: `qty: 1, unit: 'ud', date: ctx.today, assigneeId: ctx.me, slot: 'cena'`; `id` es `p0`, `p1`… en orden. Máximo 12 propuestas. Compara siempre en minúsculas y sin tildes, pero conserva el texto original en `text`, con la primera letra en mayúscula y sin punto final.

Reglas, en este orden:
- **Trozos:** corta por salto de línea, `;`, `.` seguido de espacio o fin, y `,` (no entre dos dígitos: «1,5 l»). Después corta también por « y »/« e » salvo dentro de una tarea («limpiar baño y cocina» es una sola). En un trozo de compra, « y » separa artículos. Si tras « y » viene `que`, un nombre de miembro, `falta`, `compra`, `hay que`, un día de la semana, `hoy`, `mañana` o un verbo de comida, siempre corta. Quita un « y » o `que` sobrante al principio.
- **Fecha:** `hoy`, `pasado mañana`, `mañana` (nunca en «por la mañana» ni «de la mañana»), día de la semana con o sin `el`/`este` (la primera fecha desde hoy, incluido hoy), `el 28` (ese día del mes actual o, si ya pasó, del siguiente). Se quita del texto.
- **Hora:** `a las 8`, `a las 18:30`, `a la 1`; con `de la tarde` o `de la noche` y hora menor que 12, suma 12. Formato `HH:MM`. Se quita del texto.
- **Comida:** el trozo tiene `cena`, `cenar`, `cenamos`, `cenaremos` (slot `cena`) o `comida`, `comer`, `comemos`, `comeremos`, `almorzar` (slot `comida`) como palabra completa. `text` es lo que queda sin el verbo, sin la fecha y sin `de`, `para` u `hay` sueltos al principio. Si el nombre de una receta contiene el texto, o el texto contiene el nombre de la receta, pone `recipeId` y usa el nombre de la receta. Si no queda texto, no hay propuesta.
- **Compra:** empieza por `falta`, `faltan`, `compra`, `comprar`, `hay que comprar`, `necesitamos`, `apunta`, o por un número; o no tiene verbo, fecha ni persona y el trozo anterior era compra. Usa `parseItem` con lo que queda (quita `un`, `una`, `el`, `la`, `los`, `las`, `de` iniciales).
- **Tarea:** todo lo demás. Si aparece el nombre de un miembro como palabra (con `que`, `a` o `para` delante), es la persona asignada y se quita. Verbos en subjuntivo tras `que`: pasee→Pasear, saque→Sacar, friegue→Fregar, limpie→Limpiar, barra→Barrer, ponga→Poner, tienda→Tender, recoja→Recoger, lave→Lavar, cocine→Cocinar, riegue→Regar, planche→Planchar, compre→Comprar, haga→Hacer, baje→Bajar, lleve→Llevar, llame→Llamar, ordene→Ordenar, doble→Doblar, prepare→Preparar, pase→Pasar, tire→Tirar, cambie→Cambiar; solo si es la primera palabra. Quita `hay que`, `tengo que`, `tenemos que` y `que` del principio.

2. `core/interpret.test.ts` (vitest), `today: '2026-11-24'` (martes), `me: 'ana'`, miembros ana/Ana, leo/Leo, nora/Nora, recetas r1 «Tortilla de patatas», r2 «Gazpacho andaluz». Un caso por línea, con `toMatchObject` sobre la lista completa y comprobando su longitud:
   - `Falta leche, el jueves cenamos tortilla y que Leo pasee al perro mañana` → compra Leche; comida «Tortilla de patatas» 2026-11-26 cena r1; tarea «Pasear al perro» 2026-11-25 leo.
   - `Falta leche, pan y huevos` → tres compras.
   - `comprar 2 kg de patatas` → Patatas 2 kg. · `3 tomates` → Tomates 3 ud. · `1,5 l de leche` → Leche 1.5 l.
   - `mañana comemos gazpacho` → comida Gazpacho andaluz 2026-11-25 comida r2. · `cena pizza el viernes` → Pizza 2026-11-27 cena sin recipeId.
   - `limpiar baño y cocina` → una tarea. · `hay que sacar la basura hoy` → «Sacar la basura» 2026-11-24.
   - `llamar al dentista a las 5 de la tarde` → time 17:00. · `regar las plantas el martes` → 2026-11-24. · `regar el lunes a las 9:30` → «Regar», 2026-11-30, 09:30.
   - `pasado mañana barrer el patio` → 2026-11-26 «Barrer el patio». · `barrer por la mañana` → 2026-11-24 y el texto conserva «por la mañana».
   - `el 28 comprar regalo` y `el 3 revisar caldera` → fechas 2026-11-28 y 2026-12-03 (la primera es compra; su fecha da igual).
   - `que Nora haga los deberes` → «Hacer los deberes», nora. · `planchar para Leo` → leo, «Planchar».
   - `cena` → []. · vacío y solo espacios → []. · 15 líneas `pan` → 12 propuestas.

Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 4 líneas (no lo escribas en ningún archivo) y la última debe ser exactamente:
ESTADO: HECHO
