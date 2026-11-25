import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { interpret, type Proposal } from '../core/interpret'
import { addMeal, addShoppingItem, addTask, ME, useStore } from '../state/store'
import { readSession } from '../state/auth'
import { TODAY } from '../state/dates'
import { ChatIcon, Icon, NavIcon, type NavIconName } from '../ui'
import { AutoMenuSheet } from './AutoMenuSheet'
import { ChatProposals } from './ChatProposals'
import { useChatViewport } from './useChatViewport'
import './Chat.css'

interface Turn { id: number; mine: string; proposals: Proposal[]; state: 'open' | 'done' | 'dropped' }

/** Chat (REQ-24): se pide con palabras y se responde con propuestas; nada se guarda sin confirmar. Sin proveedor de IA: entiende en el dispositivo. */
export function Chat({ open, onClose }: { open: boolean; onClose: () => void }): ReactNode {
  const s = useStore()
  const [text, setText] = useState('')
  const [turns, setTurns] = useState<Turn[]>([])
  const [menu, setMenu] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const end = useRef<HTMLDivElement>(null)
  useChatViewport(box, open)

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const root = document.getElementById('root')
    document.documentElement.classList.add('sheet-open')
    root?.setAttribute('inert', '')
    // En el móvil el teclado taparía las sugerencias: se abre al tocar el campo.
    const t = window.setTimeout(() => (matchMedia('(min-width:900px)').matches ? input.current : box.current)?.focus({ preventScroll: true }), 60)
    return () => {
      window.clearTimeout(t)
      if (!document.querySelector('.sheet.open')) { document.documentElement.classList.remove('sheet-open'); root?.removeAttribute('inert') }
      prev?.focus?.({ preventScroll: true })
    }
  }, [open])
  useEffect(() => { if (turns.length > 0) end.current?.scrollIntoView({ block: 'end' }) }, [turns])

  const other = s.members.find((m) => m.id !== ME)?.name ?? 'Ana'
  const starters: { icon: NavIconName; label: string; seed?: string }[] = [
    { icon: 'compra', label: 'Apuntar lo que falta', seed: 'Falta ' },
    { icon: 'menu', label: 'Decir qué se cena', seed: 'El viernes cenamos ' },
    { icon: 'tareas', label: 'Encargar una tarea', seed: `Que ${other} ` },
    { icon: 'hoy', label: 'Proponer el menú de la semana' },
  ]
  const start = (t: string) => { setText(t); window.setTimeout(() => { const el = input.current; if (el) { el.focus(); el.setSelectionRange(t.length, t.length) } }, 0) }

  const send = () => {
    const mine = text.trim()
    if (!mine) return
    setTurns((all) => [...all, { id: all.length, mine, proposals: interpret(mine, { today: TODAY, me: ME, members: s.members, recipes: s.recipes }), state: 'open' }])
    setText('')
  }
  const close = (id: number, state: Turn['state']) => setTurns((all) => all.map((t) => (t.id === id ? { ...t, state } : t)))

  const apply = async (id: number, list: Proposal[]) => {
    for (const p of list) {
      if (p.kind === 'shopping') await addShoppingItem({ name: p.text.trim(), qty: p.qty, unit: p.unit })
      else if (p.kind === 'task') await addTask({ title: p.text.trim(), date: p.date, assigneeId: p.assigneeId, ...(p.time ? { time: p.time } : {}) })
      else await addMeal({ date: p.date, slot: p.slot, title: p.text.trim(), servings: Math.max(1, s.members.length), ...(p.recipeId ? { recipeId: p.recipeId } : {}) })
    }
    setTurns((all) => all.map((t) => (t.id === id ? { ...t, proposals: list, state: 'done' } : t)))
  }

  const first = readSession()?.name?.trim().split(/\s+/)[0]
  return (
    <>
      {createPortal(
        <>
          <div className="chat-bg" data-open={open || undefined} onClick={onClose} />
          <div ref={box} className="chat" data-open={open || undefined} role="dialog" aria-modal="true" aria-label="Chat" tabIndex={-1} inert={!open} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
            <div className="chat-h">
              <button type="button" tabIndex={0} className="chat-btn" aria-label="Cerrar el chat" onClick={onClose}><Icon name="close" /></button>
              {turns.length > 0 && <button type="button" tabIndex={0} className="chat-btn" aria-label="Borrar la conversación" onClick={() => { setTurns([]); setText('') }}><Icon name="trash" /></button>}
            </div>
            <div className="chat-b" role="log" aria-live="polite" aria-label="Conversación">
              {turns.length === 0 ? (
                <div className="chat-0">
                  <span className="chat-mark" aria-hidden="true"><ChatIcon /></span>
                  <h2>{first ? `¿Qué hace falta, ${first}?` : '¿Qué hace falta?'}</h2>
                  <ul>{starters.map((x) => <li key={x.label}><button type="button" tabIndex={0} onClick={() => { if (x.seed) start(x.seed); else { onClose(); setMenu(true) } }}><span aria-hidden="true"><NavIcon name={x.icon} active /></span>{x.label}</button></li>)}</ul>
                </div>
              ) : turns.map((t) => (
                <div key={t.id} className="chat-t">
                  <p className="chat-me"><span className="vh">Tú: </span>{t.mine}</p>
                  {t.proposals.length === 0
                    ? <p className="chat-it">Eso todavía no sé hacerlo. Puedo apuntar compra, tareas y comidas. Por ejemplo: «Falta leche y el sábado cenamos paella».</p>
                    : <>
                      <p className="chat-it">{t.state === 'done' ? 'Hecho. Esto es lo que he añadido:' : t.state === 'dropped' ? 'De acuerdo, no añado nada.' : t.proposals.length === 1 ? '¿Lo añado así?' : '¿Los añado así?'}</p>
                      {t.state !== 'dropped' && <ChatProposals proposals={t.proposals} done={t.state === 'done'} onApply={(list) => apply(t.id, list)} onDrop={() => close(t.id, 'dropped')} />}
                    </>}
                </div>
              ))}
              <div ref={end} />
            </div>
            <form className="chat-f" onSubmit={(e) => { e.preventDefault(); send() }}>
              <label className="vh" htmlFor="chat-text">Pide o apunta algo</label>
              <textarea ref={input} id="chat-text" rows={1} value={text} maxLength={600} placeholder="Pide o apunta algo" autoComplete="off" enterKeyHint="send" onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) { e.preventDefault(); send() } }} />
              <button type="submit" tabIndex={0} aria-label="Enviar" disabled={!text.trim()}><Icon name="arrow" /></button>
            </form>
            <p className="chat-n">No se guarda nada hasta que lo confirmes.</p>
          </div>
        </>, document.body)}
      <AutoMenuSheet open={menu} onClose={() => setMenu(false)} />
    </>
  )
}
