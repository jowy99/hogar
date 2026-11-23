import { useEffect, useState } from 'react'
import type { Routine } from '../core/model'
import { describeRoutine, draftFromRoutine, repeatError, type RepeatDraft } from '../core/repeat'
import { FormRow, SegmentedControl, Sheet, Stepper } from '../ui'
import { dayLabel } from '../state/dates'
import { editTurn, endRoutine, saveRoutineFrom, skipTurn, useStore, type RoutineTurn } from '../state/store'
import { RepeatFields } from './RepeatFields'

type Mode = 'choose' | 'one' | 'following'

/** Editar un turno de una rutina: primero se elige si el cambio es solo de ese día o de ahí en adelante. Lo pasado no cambia. */
export function TurnSheet({ turn, onClose }: { turn: RoutineTurn | null; onClose: () => void }) {
  const s = useStore()
  // La hoja conserva su contenido mientras se cierra.
  const [shown, setShown] = useState<RoutineTurn | null>(turn)
  const [mode, setMode] = useState<Mode>('choose')
  const [title, setTitle] = useState('')
  const [time, setTime] = useState('')
  const [duration, setDuration] = useState(30)
  const [who, setWho] = useState('')
  const [draft, setDraft] = useState<RepeatDraft | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!turn) return
    const { occurrence: o, routine } = turn
    setShown(turn); setMode('choose'); setError('')
    setTitle(o.title); setTime(o.time ?? ''); setDuration(o.durationMin); setWho(o.assignee ?? '')
    setDraft(draftFromRoutine(routine))
  }, [turn])

  if (!shown) return null
  const { occurrence: o, routine } = shown
  const name = (id: string) => s.members.find((m) => m.id === id)?.name ?? 'Sin asignar'

  const save = () => {
    if (!title.trim()) { setError('Escribe un título.'); return }
    if (mode === 'one') {
      void editTurn(routine, {
        date: o.date,
        ...(title.trim() !== routine.title ? { title: title.trim() } : {}),
        ...(duration !== routine.durationMin ? { durationMin: duration } : {}),
        time: time || null,
        ...(who ? { assigneeId: who } : {}),
      })
    } else if (draft) {
      const bad = repeatError(draft, o.date)
      if (bad) { setError(bad); return }
      void saveRoutineFrom(routine as Routine, o.date, draft, { title: title.trim(), durationMin: duration })
    }
    onClose()
  }

  return (
    <Sheet open={!!turn} title={mode === 'choose' ? o.title : mode === 'one' ? 'Solo este turno' : 'Este y los siguientes'} onCancel={mode === 'choose' ? onClose : () => setMode('choose')} onConfirm={mode === 'choose' ? undefined : save} confirmLabel="Guardar">
      {mode === 'choose' ? (
        <>
          <p className="hint">{dayLabel(o.date)}{o.time ? `, ${o.time}` : ''}. {describeRoutine(routine, name)}.</p>
          <div className="turn-opts" style={{ marginTop: 'var(--sp-5)' }}>
            <button tabIndex={0} type="button" onClick={() => setMode('one')}>Cambiar solo este turno<small>Hora, persona o nombre de este día</small></button>
            <button tabIndex={0} type="button" onClick={() => { setTitle(routine.title); setDuration(routine.durationMin); setMode('following') }}>Cambiar este y los siguientes<small>Repetición, horarios y quién la hace</small></button>
            <button tabIndex={0} type="button" className="danger" onClick={() => { void skipTurn(routine, o.date); onClose() }}>Quitar solo este turno</button>
            <button tabIndex={0} type="button" className="danger" onClick={() => { if (confirm(`«${routine.title}» dejará de repetirse desde el ${dayLabel(o.date).toLowerCase()}. ¿Terminarla?`)) { void endRoutine(routine as Routine, o.date); onClose() } }}>Terminar la rutina aquí<small>Este turno y los siguientes desaparecen</small></button>
          </div>
        </>
      ) : (
        <>
          <div className="group">
            <FormRow label="Título"><input id="tn-title" value={title} maxLength={80} autoComplete="off" onChange={(e) => { setTitle(e.target.value); setError('') }} /></FormRow>
            <div className="frow rep-row"><span>Duración</span><Stepper label="Duración" value={duration} min={5} max={480} unit="min" step={5} onChange={setDuration} /></div>
            {mode === 'one' && <FormRow label="Hora"><input id="tn-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} /></FormRow>}
          </div>
          {mode === 'one' && <><h4 className="ghead">Responsable</h4><SegmentedControl label="Responsable" value={who} onChange={setWho} options={s.members.map((m) => ({ value: m.id, label: m.name }))} /></>}
          {mode === 'following' && draft && <RepeatFields d={draft} set={(p) => { setDraft({ ...draft, ...p }); setError('') }} members={s.members} startDate={o.date} allowNone={false} />}
          {error && <p className="hint form-error" role="alert">{error}</p>}
        </>
      )}
    </Sheet>
  )
}
