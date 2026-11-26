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
/** Imperativo de tú → infinitivo («Leo, saca la basura»). «compra» no está: es una compra. */
const IMP: Record<string, string> = { saca: 'Sacar', pon: 'Poner', friega: 'Fregar', limpia: 'Limpiar', barre: 'Barrer', tiende: 'Tender', recoge: 'Recoger', lava: 'Lavar', cocina: 'Cocinar', riega: 'Regar', plancha: 'Planchar', haz: 'Hacer', baja: 'Bajar', lleva: 'Llevar', llama: 'Llamar', ordena: 'Ordenar', dobla: 'Doblar', prepara: 'Preparar', pasa: 'Pasar', tira: 'Tirar', cambia: 'Cambiar', pasea: 'Pasear' }
/** Platos corrientes: «el viernes pizza» es una comida aunque no diga «cenamos». */
const DISH = /^(?:pizza|pasta|paella|lentejas|garbanzos|ensalada|hamburguesas?|sushi|tortilla|sopa|arroz|pescado|pollo|macarrones|espaguetis|cocido|croquetas|lasaña|tacos|pure)(?: |$)/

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
  for (const person of ctx.members) {
    const v = plain(s).match(new RegExp(`^${plain(person.name).replace(/[^a-zñ0-9 ]/g, '.')} ([a-zñ]+)`))
    if (v && (Object.hasOwn(IMP, v[1]) || Object.hasOwn(DO, v[1]) || hasVerb(v[1]))) return { id: person.id, rest: tidy(s.slice(v[0].length - v[1].length)) }
  }
  return { rest: s }
}

const isMeal = (p: string) => word([...DINNER, ...LUNCH].join('|')).test(p)
const hasVerb = (p: string) => /^(?:hay que|tengo que|tenemos que|que) /.test(p) || /^[a-zñ]+(?:ar|er|ir)(?:se|lo|la|los|las)?(?: |$)/.test(p) || Object.hasOwn(IMP, p.split(' ')[0])

/** «Leo, saca…» → «Leo saca…»: la coma tras un nombre al empezar no separa frases. */
function vocative(text: string, names: string): string {
  if (!names) return text
  const p = plain(text)
  let out = '', last = 0
  for (const m of p.matchAll(new RegExp(`(?:^|[\\n;.,]\\s*|\\s[ye]\\s+)(?:${names})(\\s*,\\s*)`, 'g'))) {
    const at = m.index + m[0].length - m[1].length
    out += `${text.slice(last, at)} `
    last = at + m[1].length
  }
  return out + text.slice(last)
}

function split(text: string, ctx: InterpretContext): string[] {
  const names = ctx.members.map((m) => plain(m.name)).join('|')
  const starts = new RegExp(`^(?:que |faltan? |compra|hay que |hoy |mañana |pasado mañana |(?:el |este )?(?:${DAYS.join('|')}) |(?:${[...DINNER, ...LUNCH].join('|')}) ${names ? `|(?:${names}) ` : ''})`)
  const out: string[] = []
  let buying = false
  for (const part of vocative(text, names).split(/[\n;]+|\.(?=\s|$)|,(?!\d)|(?<!\d),/)) {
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

/** Preguntas, saludos y encargos ajenos a la casa no son cosas que apuntar. «que Leo…» (sin tilde) sí lo es. */
const isTalk = (text: string) => /\?\s*$|^\s*(?:¿|qué|cómo|cuándo|cuánt[oa]s?|quién|dónde|cuál|por qué)(?![a-záéíóúñ])/i.test(text)
  || /^\s*(?:dime|cuéntame|escribe|traduce|calcula|busca|explica(?:me)?|háblame|recomiéndame|resume|inventa|quiero saber|sabes)(?![a-záéíóúñ])/i.test(text)
  || /^\s*[¡]?(?:hola|buenas|buenos días|buenas tardes|buenas noches|gracias|adiós|vale|ok|sí|no)[!.\s]*$/i.test(text)

export function interpret(text: string, ctx: InterpretContext): Proposal[] {
  if (isTalk(text)) return []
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
    if (when.found && !at.time && DISH.test(p)) {
      const recipe = ctx.recipes.find((r) => plain(r.name).includes(p) || p.includes(plain(r.name)))
      list.push({ ...base, kind: 'meal', date: when.date, slot: 'cena', text: recipe?.name ?? cap(at.rest), ...(recipe ? { recipeId: recipe.id } : {}) })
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
    const verb = DO[first] ?? (Object.hasOwn(IMP, first) ? IMP[first] : undefined)
    const title = verb ? `${verb}${rest.slice(first.length)}` : cap(rest)
    if (title) list.push({ ...base, date: when.date, text: title, assigneeId: person.id ?? ctx.me, ...(at.time ? { time: at.time } : {}) })
  }
  return list
}
