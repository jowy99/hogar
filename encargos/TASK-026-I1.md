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

CAMBIO DE PLANTEAMIENTO DEL DIRECTOR: el encargo era demasiado grande. Las pruebas que ya escribiste en `interpret.test.ts` están bien: no las toques. Sustituye `prototype/src/core/interpret.ts` ENTERO por este código, ya probado contra ellas (22 de 22), sin interpretarlo, y ejecuta `npm --prefix prototype run check`:
```ts
/** Intérprete local de frases sencillas (REQ-24). Puro: sin red y sin hora local. */
import { parseItem } from './quickAdd'

export type ProposalKind = 'shopping' | 'task' | 'meal'
export interface Proposal { id: string; kind: ProposalKind; text: string; qty: number; unit: string; date: string; time?: string; assigneeId: string; slot: 'comida' | 'cena'; recipeId?: string }
export interface InterpretContext { today: string; me: string; members: { id: string; name: string }[]; recipes: { id: string; name: string }[] }

const MAX = 12
const DAYS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']
const DINNER = ['cena', 'cenar', 'cenamos', 'cenaremos']
const LUNCH = ['comida', 'comer', 'comemos', 'comeremos', 'almorzar']
const BUY = /^(?:hay que comprar|faltan?|comprar?|necesitamos|apunta)\s+/
const DO: Record<string, string> = { pasee: 'Pasear', saque: 'Sacar', friegue: 'Fregar', limpie: 'Limpiar', barra: 'Barrer', ponga: 'Poner', tienda: 'Tender', recoja: 'Recoger', lave: 'Lavar', cocine: 'Cocinar', riegue: 'Regar', planche: 'Planchar', compre: 'Comprar', haga: 'Hacer', baje: 'Bajar', lleve: 'Llevar', llame: 'Llamar', ordene: 'Ordenar', doble: 'Doblar', prepare: 'Preparar', pase: 'Pasar', tire: 'Tirar', cambie: 'Cambiar' }

/** Minúsculas y sin tildes, con la misma longitud que el original (la ñ se conserva). */
const plain = (s: string) => [...s].map((c) => (c === 'ñ' || c === 'Ñ' ? 'ñ' : c.normalize('NFD')[0].toLowerCase())).join('')
const tidy = (s: string) => s.replace(/\s+/g, ' ').replace(/^[\s,]+|[\s,.]+$/g, '')
const cap = (s: string) => s.charAt(0).toLocaleUpperCase('es-ES') + s.slice(1)
const cut = (s: string, at: number, len: number) => tidy(`${s.slice(0, at)} ${s.slice(at + len)}`)
const plus = (iso: string, n: number) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
/** Palabra completa en español: `\b` no entiende tildes ni eñes. */
const word = (body: string) => new RegExp(`(?<![a-zñ0-9])(?:${body})(?![a-zñ0-9])`)

function takeDate(s: string, today: string): { date: string; rest: string; found: boolean } {
  const p = plain(s)
  const hit = (re: RegExp, date: (m: RegExpMatchArray) => string) => { const m = p.match(re); return m ? { date: date(m), rest: cut(s, m.index!, m[0].length), found: true } : null }
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay()
  return hit(word('pasado mañana'), () => plus(today, 2))
    ?? hit(new RegExp(`(?<!(?:por|de) la )${word('mañana').source}`), () => plus(today, 1))
    ?? hit(word('hoy'), () => today)
    ?? hit(word(`(?:el |este )?(${DAYS.join('|')})`), (m) => plus(today, (DAYS.indexOf(m[1]) - dow + 7) % 7))
    ?? hit(word('el ([0-9]{1,2})'), (m) => {
      const day = Number(m[1]), [y, mo, d] = today.split('-').map(Number)
      return new Date(Date.UTC(y, mo - 1 + (day < d ? 1 : 0), day)).toISOString().slice(0, 10)
    })
    ?? { date: today, rest: s, found: false }
}

function takeTime(s: string): { time?: string; rest: string } {
  const m = plain(s).match(/(?<![a-zñ0-9])a las? (\d{1,2})(?::(\d{2}))?(?: de la (mañana|tarde|noche))?(?![a-zñ0-9])/)
  if (!m) return { rest: s }
  let h = Number(m[1])
  if ((m[3] === 'tarde' || m[3] === 'noche') && h < 12) h += 12
  if (h > 23 || Number(m[2] ?? 0) > 59) return { rest: s }
  return { time: `${String(h).padStart(2, '0')}:${m[2] ?? '00'}`, rest: cut(s, m.index!, m[0].length) }
}

function takePerson(s: string, ctx: InterpretContext): { id?: string; rest: string } {
  for (const person of ctx.members) {
    const m = plain(s).match(word(`(?:que |para )${plain(person.name).replace(/[^a-zñ0-9 ]/g, '.')}`))
    if (m) return { id: person.id, rest: cut(s, m.index!, m[0].length) }
  }
  return { rest: s }
}

const isMeal = (p: string) => word([...DINNER, ...LUNCH].join('|')).test(p)
const hasVerb = (p: string) => /^(?:hay que|tengo que|tenemos que|que) /.test(p) || /^[a-zñ]+(?:ar|er|ir)(?:se|lo|la|los|las)?(?: |$)/.test(p)

function split(text: string, ctx: InterpretContext): string[] {
  const names = ctx.members.map((m) => plain(m.name)).join('|')
  const starts = new RegExp(`^(?:que |faltan? |compra|hay que |hoy |mañana |pasado mañana |(?:el |este )?(?:${DAYS.join('|')}) |(?:${[...DINNER, ...LUNCH].join('|')}) ${names ? `|(?:${names}) ` : ''})`)
  const out: string[] = []
  let buying = false
  for (const part of text.split(/[\n;]+|\.(?=\s|$)|,(?!\d)|(?<!\d),/)) {
    let piece = tidy(part ?? '').replace(/^(?:y|e)\s+/i, '')
    while (piece) {
      const p = plain(piece)
      buying = BUY.test(p) || /^\d/.test(p) || (buying && !hasVerb(p) && !isMeal(p))
      let at = -1, len = 0
      for (const m of p.matchAll(/ [ye] /g)) if (buying || starts.test(p.slice(m.index + m[0].length))) { at = m.index; len = m[0].length; break }
      out.push(at < 0 ? piece : tidy(piece.slice(0, at)))
      piece = at < 0 ? '' : tidy(piece.slice(at + len))
    }
  }
  return out.filter((x) => /\p{L}/u.test(x))
}

export function interpret(text: string, ctx: InterpretContext): Proposal[] {
  const list: Proposal[] = []
  for (const piece of split(text, ctx)) {
    if (list.length >= MAX) break
    const base: Proposal = { id: `p${list.length}`, kind: 'task', text: '', qty: 1, unit: 'ud', date: ctx.today, assigneeId: ctx.me, slot: 'cena' }
    const when = takeDate(piece, ctx.today)
    const at = takeTime(when.rest)
    const p = plain(at.rest)

    if (isMeal(p) && !BUY.test(p)) {
      const m = p.match(word([...DINNER, ...LUNCH].join('|')))!
      const name = tidy(cut(at.rest, m.index!, m[0].length).replace(/^(?:(?:de|para|hay|la|una?)\s+)+/i, ''))
      if (!name) continue
      const n = plain(name)
      const recipe = ctx.recipes.find((r) => plain(r.name).includes(n) || n.includes(plain(r.name)))
      list.push({ ...base, kind: 'meal', date: when.date, slot: LUNCH.includes(m[0]) ? 'comida' : 'cena', text: recipe?.name ?? cap(name), ...(recipe ? { recipeId: recipe.id } : {}) })
      continue
    }
    const person = takePerson(at.rest, ctx)
    if (BUY.test(p) || /^\d/.test(p) || (!when.found && !at.time && !person.id && !hasVerb(p))) {
      const item = parseItem(tidy(at.rest.slice(p.match(BUY)?.[0].length ?? 0)).replace(/^(?:un|una|el|la|los|las|de)\s+/i, ''))
      if (item) list.push({ ...base, kind: 'shopping', date: when.date, text: item.name, qty: item.qty, unit: item.unit })
      continue
    }
    const rest = tidy(person.rest.replace(/^(?:(?:hay|tengo|tenemos)\s+)?que\s+/i, ''))
    const first = plain(rest.split(' ')[0])
    const title = DO[first] ? `${DO[first]}${rest.slice(first.length)}` : cap(rest)
    if (title) list.push({ ...base, date: when.date, text: title, assigneeId: person.id ?? ctx.me, ...(at.time ? { time: at.time } : {}) })
  }
  return list
}
```

Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 4 líneas (no lo escribas en ningún archivo) y la última debe ser exactamente:
ESTADO: HECHO
