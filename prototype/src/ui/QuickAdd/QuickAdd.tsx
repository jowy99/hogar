import { useId, useRef, useState, type FormEvent } from 'react'
import { Icon } from '../Icon/Icon'
import './QuickAdd.css'

/**
 * Barra de añadir rápido en móvil, al alcance del pulgar: escribir e Intro añade y deja el cursor listo para el siguiente.
 * `onDetails` abre la hoja completa. En escritorio no se ve: allí está el botón de la cabecera.
 */
export function QuickAdd({ placeholder, what, onAdd, onDetails }: {
  placeholder: string
  /** «tarea», «artículo»: completa los nombres accesibles. */
  what: string
  /** Devuelve lo que se ha añadido para anunciarlo, o null si no hay nada que añadir. */
  onAdd: (text: string) => string | null
  onDetails: () => void
}) {
  const id = useId()
  const [text, setText] = useState('')
  const [said, setSaid] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const added = onAdd(text)
    if (added) { setText(''); setSaid(`${added}, añadido`) }
    input.current?.focus()
  }
  return (
    <form className="qadd" onSubmit={submit}>
      <label className="vh" htmlFor={id}>{placeholder}</label>
      <div className="qadd-inner">
        <div className="qadd-wrap">
          <Icon name="plus" className="qadd-icon" />
          <input ref={input} id={id} className="qadd-field" value={text} placeholder={placeholder} maxLength={120} autoComplete="off" enterKeyHint="done" onChange={(e) => setText(e.target.value)} />
        </div>
        {text.trim()
          ? <button tabIndex={0} type="submit" className="qadd-go" aria-label={`Añadir ${what} rápido`}><Icon name="check" /></button>
          : <button tabIndex={0} type="button" className="qadd-go" aria-label={`Añadir ${what} con detalles`} onClick={onDetails}><Icon name="pencil" /></button>}
      </div>
      <span className="vh" role="status">{said}</span>
    </form>
  )
}

/** Acción única en el mismo sitio, para pantallas donde no se escribe (Menú, Recetas). */
export function QuickAction({ label, onClick }: { label: string; onClick: () => void }) {
  return <div className="qadd qadd-one"><button tabIndex={0} type="button" className="qadd-full" aria-label={label} onClick={onClick}><Icon name="plus" /></button></div>
}
