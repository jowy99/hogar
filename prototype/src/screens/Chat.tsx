import { useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { interpret, type Proposal } from '../core/interpret'
import { addMeal, addShoppingItem, addTask, ME, useStore } from '../state/store'
import { readSession } from '../state/auth'
import { TODAY } from '../state/dates'
import { ChatIcon, Icon, NavIcon, type NavIconName } from '../ui'
import { AutoMenuSheet } from './AutoMenuSheet'
import { ChatProposals } from './ChatProposals'
import { useChatViewport } from './useChatViewport'
import './Chat.css'

export interface ChatTurn { id: number; mine: string; proposals: Proposal[]; state: 'open' | 'done' | 'dropped' }

/** Chat (REQ-24): solo cosas de la casa. Se pide con palabras y se responde con propuestas; nada se guarda sin confirmar. Sin proveedor de IA: entiende en el dispositivo. */
export function Chat({ turns, setTurns, onClose }: { turns: ChatTurn[]; setTurns: Dispatch<SetStateAction<ChatTurn[]>>; onClose: () => void }): ReactNode {
  const s = useStore()
  const [text, setText] = useState('')
  const [menu, setMenu] = useState(false)
  const box = useRef<HTMLElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const end = useRef<HTMLDivElement>(null)
  useChatViewport(box)

  useEffect(() => {
    // En el móvil el teclado taparía las sugerencias: se abre al tocar el campo.
    (matchMedia('(min-width:900px)').matches ? input.current : box.current)?.focus({ preventScroll: true })
  }, [])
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
  const close = (id: number, state: ChatTurn['state']) => setTurns((all) => all.map((t) => (t.id === id ? { ...t, state } : t)))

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
      <section ref={box} className="chat" aria-label="Chat" tabIndex={-1} onKeyDown={(e) => e.key === 'Escape' && onClose()}>
            <div className="chat-h">
              <button type="button" tabIndex={0} className="chat-btn" aria-label="Cerrar el chat" onClick={onClose}><Icon name="close" /></button>
              {turns.length > 0 && <button type="button" tabIndex={0} className="chat-btn" aria-label="Borrar la conversación" onClick={() => { setTurns([]); setText('') }}><Icon name="trash" /></button>}
            </div>
            <div className="chat-b" role="log" aria-live="polite" aria-label="Conversación">
              {turns.length === 0 ? (
                <div className="chat-0">
                  <span className="chat-mark" aria-hidden="true"><ChatIcon /></span>
                  <h2>{first ? `¿Qué hace falta, ${first}?` : '¿Qué hace falta?'}</h2>
                  <ul>{starters.map((x) => <li key={x.label}><button type="button" tabIndex={0} onClick={() => { if (x.seed) start(x.seed); else setMenu(true) }}><span aria-hidden="true"><NavIcon name={x.icon} active /></span>{x.label}</button></li>)}</ul>
                </div>
              ) : turns.map((t) => (
                <div key={t.id} className="chat-t">
                  <p className="chat-me"><span className="vh">Tú: </span>{t.mine}</p>
                  {t.proposals.length === 0
                    ? <p className="chat-it">Solo puedo ayudarte con tu casa: apuntar compra, tareas y comidas, o proponer el menú. Por ejemplo: «Falta leche y el sábado cenamos paella».</p>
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
          </section>
      <AutoMenuSheet open={menu} onClose={() => setMenu(false)} />
    </>
  )
}
