# TASK-026 (I2) · Hoja «¿Qué hace falta en casa?»
FILES: prototype/src/screens/Ask.tsx prototype/src/screens/Ask.css prototype/src/screens/CompraScreen.tsx
E2E: [Cc]ompra|teclado
COMMIT: feat(pedir): hoja para pedir o apuntar, con propuesta que se confirma
PATCH:
PRE:

REQ-24. Diseño cerrado, cópialo. No leas `REGLAS-UI.md`, sin imágenes, git ni documentos. Ajusta solo lo que exija TypeScript. Aún no se usa en ninguna pantalla (lo conecta I3).

1. `CompraScreen.tsx`: `function NewItemSheet` pasa a `export function NewItemSheet`. Nada más.
2. `screens/Ask.tsx`, exacto:
```tsx
import { useState, type ReactNode } from 'react'
import { interpret, type Proposal, type ProposalKind } from '../core/interpret'
import { addMeal, addShoppingItem, addTask, ME, useStore } from '../state/store'
import { dayLabel, TODAY } from '../state/dates'
import { Icon, Sheet, type IconName } from '../ui'
import { EventSheet } from './EventSheet'
import { MealSheet } from './MealSheet'
import { NewItemSheet } from './CompraScreen'
import { NewTaskSheet } from './NewTaskSheet'
import { RecipeEditorSheet } from './RecipeEditorSheet'
import './Ask.css'

type Manual = 'task' | 'item' | 'meal' | 'event' | 'recipe'
const MANUAL: { id: Manual; label: string; icon: IconName }[] = [
  { id: 'task', label: 'Tarea', icon: 'check' }, { id: 'item', label: 'Artículo', icon: 'cart' }, { id: 'meal', label: 'Comida', icon: 'fork' },
  { id: 'event', label: 'Evento', icon: 'cal' }, { id: 'recipe', label: 'Receta', icon: 'book' },
]
const KIND: Record<ProposalKind, { label: string; icon: IconName }> = { shopping: { label: 'Compra', icon: 'cart' }, task: { label: 'Tarea', icon: 'check' }, meal: { label: 'Comida', icon: 'fork' } }

/** Marca de la app con un +: pedir o apuntar. */
export function AskMark() {
  return <svg className="ask-mark" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2.4" /><rect x="13" y="3.5" width="7.5" height="7.5" rx="2.4" /><rect x="3.5" y="13" width="7.5" height="7.5" rx="2.4" /><path d="M16.75 13.2v7.1M13.2 16.75h7.1" /></svg>
}

/** Pedir o apuntar (REQ-24): una frase se convierte en propuestas que se revisan; nada se guarda sin confirmar. */
export function Ask({ open, onClose }: { open: boolean; onClose: () => void }): ReactNode {
  const s = useStore()
  const [text, setText] = useState('')
  const [items, setItems] = useState<Proposal[] | null>(null)
  const [off, setOff] = useState<Set<string>>(new Set())
  const [editing, setEditing] = useState<string | null>(null)
  const [manual, setManual] = useState<Manual | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [said, setSaid] = useState('')
  const minor = s.members.find((m) => m.id === ME)?.role === 'menor'

  const reset = () => { setText(''); setItems(null); setOff(new Set()); setEditing(null); setError('') }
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
  const chosen = (items ?? []).filter((p) => !off.has(p.id) && !blocked(p) && p.text.trim())

  const understand = () => {
    const found = interpret(text, { today: TODAY, me: ME, members: s.members, recipes: s.recipes })
    if (found.length === 0) { setError('No lo he entendido. Escríbelo de otra forma o elige qué quieres añadir.'); return }
    setError(''); setOff(new Set()); setItems(found)
  }
  const patch = (id: string, p: Partial<Proposal>) => setItems((list) => (list ?? []).map((x) => (x.id === id ? { ...x, ...p } : x)))
  const toggle = (id: string) => setOff((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n })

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
    if (p.kind === 'meal') return `${p.slot === 'cena' ? 'Cena' : 'Comida'} · ${dayLabel(p.date)}`
    return [s.members.find((m) => m.id === p.assigneeId)?.name, dayLabel(p.date), p.time].filter(Boolean).join(' · ')
  }

  return (
    <>
      <Sheet open={open} title={items ? 'Esto es lo que he entendido' : '¿Qué hace falta en casa?'} onCancel={close} onConfirm={items ? () => void apply() : undefined} confirmLabel={busy ? 'Añadiendo…' : chosen.length === 1 ? 'Añadir 1' : `Añadir ${chosen.length}`}>
        <div className="ask">
          <form className="ask-in" onSubmit={(e) => { e.preventDefault(); understand() }}>
            <label className="vh" htmlFor="ask-text">Pide o apunta algo</label>
            <textarea id="ask-text" rows={items ? 2 : 3} value={text} maxLength={600} placeholder="Falta leche y el jueves cenamos tortilla" aria-invalid={!!error} aria-describedby={error ? 'ask-err' : 'ask-note'}
              onChange={(e) => { setText(e.target.value); setError('') }}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); understand() } }} />
            <button type="submit" tabIndex={0} aria-label="Entender" disabled={!text.trim()}><Icon name="arrow" /></button>
          </form>
          {error && <p id="ask-err" className="form-error" role="alert">{error}</p>}
          {items ? (
            <ul className="ask-list">
              {items.map((p) => {
                const why = blocked(p)
                const on = !off.has(p.id) && !why
                return (
                  <li key={p.id} className={on ? undefined : 'off'}>
                    <div className="ask-row">
                      <button type="button" tabIndex={0} className="ask-check" role="checkbox" aria-checked={on} disabled={!!why} aria-label={`Añadir ${p.text}`} onClick={() => toggle(p.id)}><Icon name={on ? 'check' : KIND[p.kind].icon} /></button>
                      <span className="ask-t"><b>{p.text || 'Sin nombre'}</b><small>{why ? `${why} · ${detail(p)}` : detail(p)}</small></span>
                      <button type="button" tabIndex={0} className="ask-edit" aria-expanded={editing === p.id} aria-label={`Cambiar ${p.text}`} onClick={() => setEditing((x) => (x === p.id ? null : p.id))}>Cambiar</button>
                    </div>
                    {editing === p.id && (
                      <div className="ask-form">
                        <div className="ask-kinds" role="group" aria-label="Qué es">{(Object.keys(KIND) as ProposalKind[]).map((k) => <button key={k} type="button" tabIndex={0} aria-pressed={p.kind === k} onClick={() => patch(p.id, { kind: k })}>{KIND[k].label}</button>)}</div>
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
          ) : (
            <>
              <p className="ask-or">O elige tú</p>
              <div className="ask-manual">
                {MANUAL.filter((m) => !minor || m.id === 'item').map((m) => <button key={m.id} type="button" tabIndex={0} onClick={() => pick(m.id)}><span><Icon name={m.icon} /></span>{m.label}</button>)}
              </div>
            </>
          )}
          <p id="ask-note" className="ask-note">Lo interpreta este dispositivo. Nada se guarda hasta que confirmes.</p>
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
```
3. `screens/Ask.css` (busca antes con grep que `.ask` no exista):
```css
/* Pedir o apuntar (REQ-24) */
.ask-mark{fill:none}
.ask-mark rect{fill:currentColor;stroke:none}
.ask-mark path{stroke-width:3;stroke-linecap:round}
.ask{display:grid;gap:var(--sp-4);padding:0 var(--sp-4)}
.ask p{margin:0}
.ask-in{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:var(--sp-2);padding:6px 6px 6px 18px;border-radius:24px;background:var(--surface);box-shadow:inset 0 0 0 1px var(--line)}
.ask-in:focus-within{box-shadow:inset 0 0 0 2px var(--accent)}
.ask-in textarea{width:100%;box-sizing:border-box;padding:10px 0;border:0;background:none;color:var(--fg);font:400 18px/1.4 var(--text);resize:none;outline:0}
.ask-in textarea::placeholder{color:var(--muted);opacity:1}
.ask-in button{display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:var(--accent);color:var(--accent-fg)}
.ask-in button svg{width:20px;height:20px;stroke-width:2.4;rotate:-90deg}
.ask-in button:disabled{background:var(--fill);color:var(--muted)}
.ask button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.ask-or,.ask-note{font-size:14px;color:var(--muted)}
.ask-manual{display:grid;grid-template-columns:repeat(auto-fit,minmax(52px,1fr));gap:var(--sp-1)}
.ask-manual button{display:grid;justify-items:center;gap:6px;min-width:0;padding:4px 0;border:0;border-radius:14px;background:none;color:var(--fg);font:600 13px var(--text)}
.ask-manual span{display:grid;place-items:center;width:52px;height:52px;border-radius:18px;background:var(--surface);color:var(--accent)}
.ask-manual svg{width:23px;height:23px}
.ask-list{display:grid;margin:0;padding:0;border-radius:24px;background:var(--surface);list-style:none;overflow:hidden}
.ask-list li + li{border-top:1px solid var(--sep)}
.ask-row{display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;gap:var(--sp-2);padding:8px 8px 8px 10px}
.ask-check{display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:none;color:var(--accent)}
.ask-check svg{box-sizing:border-box;width:28px;height:28px;padding:5px;border-radius:50%;background:var(--tint-bg);stroke-width:2.6}
.ask-check[aria-checked="true"] svg{background:var(--accent);color:var(--accent-fg)}
.ask-t{display:grid;min-width:0;line-height:1.3}
.ask-t b{font-weight:600;overflow-wrap:anywhere}
.ask-t small{font-size:14px;color:var(--muted)}
.off .ask-t b{color:var(--muted);text-decoration:line-through}
.ask-edit{min-height:44px;padding:0 10px;border:0;border-radius:999px;background:none;color:var(--accent);font:650 15px var(--text)}
.ask-form{display:grid;gap:var(--sp-3);padding:4px 16px 16px}
.ask-form .frow{padding:0}
.ask-kinds{display:grid;grid-template-columns:repeat(3,1fr);gap:3px;padding:3px;border-radius:999px;background:var(--fill)}
.ask-kinds button{min-height:44px;border:0;border-radius:999px;background:none;color:var(--fg);font:600 15px var(--text)}
.ask-kinds button[aria-pressed="true"]{background:var(--seg-lens);color:var(--accent);box-shadow:0 1px 3px rgb(0 0 0/.16)}
.ask-said{position:fixed;z-index:30;left:50%;bottom:calc(var(--tab-h) + var(--sp-4));translate:-50% 20px;margin:0;padding:12px 20px;border-radius:999px;background:var(--fg);color:var(--bg);font:650 15px var(--text);white-space:nowrap;opacity:0;pointer-events:none;transition:opacity .25s,translate .25s}
.ask-said[data-on]{opacity:1;translate:-50% 0}
@media (prefers-reduced-motion:reduce){.ask-said{transition:none}}
```
Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 3 líneas (no lo escribas en ningún archivo) y la última debe ser exactamente:
ESTADO: HECHO
