import { useState } from 'react'
import type { Proposal, ProposalKind } from '../core/interpret'
import { dishKind } from '../core/dishKind'
import { useStore } from '../state/store'
import { dayLabel } from '../state/dates'
import { Icon, NavIcon, Plate, Product } from '../ui'

const KIND: Record<ProposalKind, string> = { shopping: 'Compra', task: 'Tarea', meal: 'Comida' }

/** Tarjeta de propuestas: se cambian, se quitan o se añaden. */
export function ChatProposals({ proposals, done, onApply, onDrop }: { proposals: Proposal[]; done: boolean; onApply: (list: Proposal[]) => Promise<void>; onDrop: () => void }) {
  const s = useStore()
  const [draft, setDraft] = useState(proposals)
  const [editing, setEditing] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const list = done ? proposals : draft

  /** Un hueco de menú ocupado no se pisa. */
  const blocked = (p: Proposal): string => {
    const taken = !done && p.kind === 'meal' ? s.meals.find((m) => m.date === p.date && m.slot === p.slot) : undefined
    return taken ? `Ya hay ${taken.title}` : ''
  }
  const ready = draft.filter((p) => !blocked(p) && p.text.trim())
  const patch = (id: string, c: Partial<Proposal>) => setDraft((all) => all.map((p) => (p.id === id ? { ...p, ...c } : p)))
  const detail = (p: Proposal) => {
    const day = dayLabel(p.date).toLocaleLowerCase('es-ES')
    if (p.kind === 'shopping') return `Compra · ${String(p.qty).replace('.', ',')} ${p.unit}`
    if (p.kind === 'meal') return `${p.slot === 'cena' ? 'Cena' : 'Comida'} · ${day}`
    return [s.members.find((m) => m.id === p.assigneeId)?.name, day, p.time].filter(Boolean).join(' · ')
  }
  const picture = (p: Proposal) => p.kind === 'meal'
    ? <Plate kind={dishKind(s.recipes.find((r) => r.id === p.recipeId) ?? { name: p.text, ingredients: [] })} />
    : p.kind === 'shopping' ? <Product name={p.text} fallback={<NavIcon name="compra" active />} /> : <NavIcon name="tareas" active />
  const apply = async () => { if (busy || ready.length === 0) return; setBusy(true); setEditing(null); await onApply(ready); setBusy(false) }

  return (
    <div className="chat-card">
      <ul>
        {list.map((p) => {
          const why = blocked(p)
          return (
            <li key={p.id} className={why ? 'off' : undefined}>
              <div className="chat-row">
                <span className="chat-pic" data-kind={p.kind} aria-hidden="true">{picture(p)}</span>
                <span className="chat-x"><b>{p.text || 'Sin nombre'}</b><small>{why ? `${why} · ${detail(p)}` : detail(p)}</small></span>
                {done ? <Icon name="check" className="chat-ok" /> : <>
                  <button type="button" tabIndex={0} className="chat-e" aria-expanded={editing === p.id} aria-label={`Cambiar ${p.text}`} onClick={() => setEditing((x) => (x === p.id ? null : p.id))}><Icon name="pencil" /></button>
                  <button type="button" tabIndex={0} className="chat-e" aria-label={`Quitar ${p.text}`} onClick={() => { const rest = draft.filter((x) => x.id !== p.id); if (rest.length) setDraft(rest); else onDrop() }}><Icon name="close" /></button>
                </>}
              </div>
              {!done && editing === p.id && (
                <div className="chat-form">
                  <div className="chat-kind" role="group" aria-label="Qué es">{(Object.keys(KIND) as ProposalKind[]).map((k) => <button key={k} type="button" tabIndex={0} aria-pressed={p.kind === k} onClick={() => patch(p.id, { kind: k })}>{KIND[k]}</button>)}</div>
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
      {!done && (
        <div className="chat-acts">
          <button type="button" tabIndex={0} className="go" disabled={busy || ready.length === 0} onClick={() => void apply()}>{busy ? 'Añadiendo…' : ready.length > 1 ? `Añadir ${ready.length}` : 'Añadir'}</button>
          <button type="button" tabIndex={0} onClick={onDrop}>Descartar</button>
        </div>
      )}
    </div>
  )
}
