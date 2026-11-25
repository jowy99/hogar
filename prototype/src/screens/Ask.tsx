import { useMemo, useState, type ReactNode } from 'react'
import { interpret, type Proposal, type ProposalKind } from '../core/interpret'
import { addMeal, addShoppingItem, addTask, ME, useStore } from '../state/store'
import { dayLabel, TODAY } from '../state/dates'
import { Icon, Plate, Product, Sheet, type IconName } from '../ui'
import { dishKind } from '../core/dishKind'
import { EventSheet } from './EventSheet'
import { MealSheet } from './MealSheet'
import { NewItemSheet } from './CompraScreen'
import { NewTaskSheet } from './NewTaskSheet'
import { RecipeEditorSheet } from './RecipeEditorSheet'
import './Ask.css'

export type Manual = 'task' | 'item' | 'meal' | 'event' | 'recipe'
const MANUAL: { id: Manual; label: string; hint: string; icon: IconName }[] = [
  { id: 'task', label: 'Tarea', hint: 'Algo que hay que hacer', icon: 'check' },
  { id: 'item', label: 'Compra', hint: 'Algo que falta en casa', icon: 'cart' },
  { id: 'meal', label: 'Comida', hint: 'Qué se come o se cena', icon: 'fork' },
  { id: 'event', label: 'Evento', hint: 'Una cita o un plan', icon: 'cal' },
  { id: 'recipe', label: 'Receta', hint: 'Para tenerla a mano', icon: 'book' },
]
const EXAMPLE = 'Falta leche, el sábado cenamos paella y que Leo saque la basura mañana'
const KIND: Record<ProposalKind, { label: string; icon: IconName }> = { shopping: { label: 'Compra', icon: 'cart' }, task: { label: 'Tarea', icon: 'check' }, meal: { label: 'Comida', icon: 'fork' } }

/** Marca de la app con un +: pedir o apuntar. */
export function AskMark() {
  return <svg className="ask-mark" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2.4" /><rect x="13" y="3.5" width="7.5" height="7.5" rx="2.4" /><rect x="3.5" y="13" width="7.5" height="7.5" rx="2.4" /><path d="M16.75 13.2v7.1M13.2 16.75h7.1" /></svg>
}

/** Añadir (REQ-24): se elige qué, o se escriben varias cosas seguidas y se reparten; nada se guarda sin confirmar. */
export function Ask({ open, first, onClose }: { open: boolean; first: Manual; onClose: () => void }): ReactNode {
  const s = useStore()
  const [text, setText] = useState('')
  const [focused, setFocused] = useState(false)
  const [off, setOff] = useState<Set<string>>(new Set())
  const [edits, setEdits] = useState<Record<string, Partial<Proposal>>>({})
  const [editing, setEditing] = useState<string | null>(null)
  const [manual, setManual] = useState<Manual | null>(null)
  const [busy, setBusy] = useState(false)
  const [said, setSaid] = useState('')
  const minor = s.members.find((m) => m.id === ME)?.role === 'menor'

  const reset = () => { setText(''); setFocused(false); setOff(new Set()); setEdits({}); setEditing(null) }
  const close = () => { reset(); onClose() }
  const pick = (k: Manual) => { reset(); onClose(); setManual(k) }

  /** Un menor solo añade a la compra; un hueco de menú ocupado no se pisa. */
  const blocked = (p: Proposal): string => {
    if (minor && p.kind !== 'shopping') return 'Solo una persona adulta puede añadirlo'
    if (p.kind === 'meal') {
      const taken = s.meals.find((m) => m.date === p.date && m.slot === p.slot)
      if (taken) return `Ya hay ${taken.title}`
    }
    return ''
  }
  const found = useMemo(() => interpret(text, { today: TODAY, me: ME, members: s.members, recipes: s.recipes }), [text, s.members, s.recipes])
  // La clave es lo entendido, no la posición: así un cambio no salta a otra propuesta al seguir escribiendo.
  const items = found.map((p) => { const key = `${p.kind}|${p.text}|${p.date}`; return { ...p, ...edits[key], id: key } }).filter((p, i, all) => !off.has(p.id) && all.findIndex((x) => x.id === p.id) === i)
  const chosen = items.filter((p) => !blocked(p) && p.text.trim())
  const writing = text.trim() !== ''
  const kinds = MANUAL.filter((m) => !minor || m.id === 'item').sort((a, b) => Number(b.id === first) - Number(a.id === first))
  const patch = (id: string, p: Partial<Proposal>) => setEdits((e) => ({ ...e, [id]: { ...e[id], ...p } }))

  const apply = async () => {
    if (busy || chosen.length === 0) return
    setBusy(true)
    for (const p of chosen) {
      if (p.kind === 'shopping') await addShoppingItem({ name: p.text.trim(), qty: p.qty, unit: p.unit })
      else if (p.kind === 'task') await addTask({ title: p.text.trim(), date: p.date, assigneeId: p.assigneeId, ...(p.time ? { time: p.time } : {}) })
      else await addMeal({ date: p.date, slot: p.slot, title: p.text.trim(), servings: Math.max(1, s.members.length), ...(p.recipeId ? { recipeId: p.recipeId } : {}) })
    }
    setBusy(false)
    setSaid(chosen.length === 1 ? '1 cosa añadida' : `${chosen.length} cosas añadidas`)
    window.setTimeout(() => setSaid(''), 4000)
    close()
  }

  const detail = (p: Proposal) => {
    if (p.kind === 'shopping') return `Compra · ${String(p.qty).replace('.', ',')} ${p.unit}`
    if (p.kind === 'meal') return `${p.slot === 'cena' ? 'Cena' : 'Comida'} · ${dayLabel(p.date).toLocaleLowerCase('es-ES')}`
    return [s.members.find((m) => m.id === p.assigneeId)?.name, dayLabel(p.date).toLocaleLowerCase('es-ES'), p.time].filter(Boolean).join(' · ')
  }

  const picture = (p: Proposal) => p.kind === 'meal'
    ? <Plate kind={dishKind(s.recipes.find((r) => r.id === p.recipeId) ?? { name: p.text, ingredients: [] })} />
    : p.kind === 'shopping' ? <Product name={p.text} fallback={<Icon name="cart" />} /> : <Icon name="check" />

  return (
    <>
      <Sheet open={open} title="Añadir" onCancel={close} onConfirm={writing && chosen.length > 0 ? () => void apply() : undefined} confirmLabel={busy ? 'Añadiendo…' : chosen.length === 1 ? 'Añadir 1 cosa' : `Añadir ${chosen.length} cosas`}>
        <div className="ask" data-writing={writing || undefined} data-focused={focused || undefined}>
          <ul className="ask-kinds">
            {kinds.map((m) => (
              <li key={m.id}><button type="button" tabIndex={0} onClick={() => pick(m.id)}>
                <span className="ask-ic" aria-hidden="true"><Icon name={m.icon} /></span>
                <span className="ask-t"><b>{m.label}</b><small>{m.hint}</small></span>
                <Icon name="chev" className="ask-chev" />
              </button></li>
            ))}
          </ul>
          <div className="ask-write">
            <label htmlFor="ask-text"><b>¿Varias cosas a la vez?</b><small>Escríbelas seguidas y cada una irá a su sitio.</small></label>
            <textarea id="ask-text" data-late={matchMedia('(max-width:899px)').matches || undefined} rows={2} value={text} maxLength={600} placeholder="Escribe aquí" autoComplete="off" enterKeyHint="done" aria-describedby="ask-note"
              onChange={(e) => setText(e.target.value)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) { e.preventDefault(); const go = document.querySelector<HTMLElement>('.sheet.open .sheet-btn'); if (go) go.focus(); else e.currentTarget.blur() } }} />
            {!writing && <button type="button" tabIndex={0} className="ask-try" onMouseDown={(e) => e.preventDefault()} onClick={() => setText(EXAMPLE)}>Ver un ejemplo</button>}
          </div>
          {writing && items.length > 0 && (
            <ul className="ask-list" aria-label="Lo que se va a añadir">
              {items.map((p) => {
                const why = blocked(p)
                return (
                  <li key={p.id} className={why ? 'off' : undefined}>
                    <div className="ask-row">
                      <span className="ask-ic" data-kind={p.kind} aria-hidden="true">{picture(p)}</span>
                      <span className="ask-t"><b>{p.text || 'Sin nombre'}</b><small>{why ? `${why} · ${detail(p)}` : detail(p)}</small></span>
                      <button type="button" tabIndex={0} className="ask-edit" aria-expanded={editing === p.id} aria-label={`Cambiar ${p.text}`} onClick={() => setEditing((x) => (x === p.id ? null : p.id))}><span>Cambiar</span><Icon name="pencil" /></button>
                      <button type="button" tabIndex={0} className="ask-x" aria-label={`Quitar ${p.text}`} onClick={() => setOff((o) => new Set(o).add(p.id))}><Icon name="close" /></button>
                    </div>
                    {editing === p.id && (
                    <div className="ask-form">
                      <div className="ask-kind" role="group" aria-label="Qué es">{(Object.keys(KIND) as ProposalKind[]).map((k) => <button key={k} type="button" tabIndex={0} aria-pressed={p.kind === k} onClick={() => patch(p.id, { kind: k })}>{KIND[k].label}</button>)}</div>
                      <label className="frow"><span>Nombre</span><input value={p.text} maxLength={120} onChange={(e) => patch(p.id, { text: e.target.value, recipeId: undefined })} /></label>
                      {p.kind === 'shopping' && <label className="frow"><span>Cantidad ({p.unit})</span><input inputMode="decimal" defaultValue={String(p.qty).replace('.', ',')} onChange={(e) => { const n = parseFloat(e.target.value.replace(',', '.')); if (n > 0) patch(p.id, { qty: n }) }} /></label>}
                      {p.kind !== 'shopping' && <label className="frow"><span>Día</span><input type="date" value={p.date} onChange={(e) => { if (e.target.value) patch(p.id, { date: e.target.value }) }} /></label>}
                      {p.kind === 'meal' && <label className="frow"><span>Momento</span><select value={p.slot} onChange={(e) => patch(p.id, { slot: e.target.value as 'comida' | 'cena' })}><option value="comida">Comida</option><option value="cena">Cena</option></select></label>}
                      {p.kind === 'task' && <label className="frow"><span>Quién</span><select value={p.assigneeId} onChange={(e) => patch(p.id, { assigneeId: e.target.value })}>{s.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>}
                    </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
          {writing && found.length === 0 && <p className="ask-note" role="status">Sigue escribiendo: qué falta, qué se cena o quién hace qué.</p>}
          {writing && <p id="ask-note" className="ask-note">No se guarda nada hasta que pulses Añadir.</p>}
          {writing && <p className="vh" role="status">{chosen.length === 1 ? '1 cosa lista para añadir' : `${chosen.length} cosas listas para añadir`}</p>}
        </div>
      </Sheet>
      <NewTaskSheet open={manual === 'task'} onClose={() => setManual(null)} defaultDate={TODAY} />
      <NewItemSheet open={manual === 'item'} onClose={() => setManual(null)} />
      <MealSheet open={manual === 'meal'} target={{ date: TODAY, slot: 'cena' }} onClose={() => setManual(null)} />
      <EventSheet open={manual === 'event'} defaultDate={TODAY} onClose={() => setManual(null)} />
      <RecipeEditorSheet open={manual === 'recipe'} onClose={() => setManual(null)} />
      <p className="ask-said" role="status" data-on={said ? true : undefined}>{said}</p>
    </>
  )
}
