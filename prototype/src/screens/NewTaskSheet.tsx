import { useState, useEffect } from 'react'
import type { Task } from '../core/model'
import { blankRepeat, buildRoutine, repeatError, weekdayOf, type RepeatDraft } from '../core/repeat'
import { RepeatFields } from './RepeatFields'
import { FormRow, SegmentedControl, Sheet, TextButton } from '../ui'
import { addRoutine, addTask, deleteTask, updateTask, useStore } from '../state/store'
export function NewTaskSheet({ open, onClose, defaultDate, task, repeat }: { open: boolean; onClose: () => void; defaultDate: string; task?: Task; repeat?: boolean }) {
  const s = useStore()
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(defaultDate)
  const [time, setTime] = useState('18:00')
  const [duration, setDuration] = useState(30)
  const [assignee, setAssignee] = useState(s.members[0]?.id ?? '')
  const [rep, setRep] = useState<RepeatDraft>(() => blankRepeat(defaultDate, s.members[0]?.id ?? ''))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    if (task) {
      setTitle(task.title)
      setDate(task.date)
      setTime(task.time ?? '')
      setDuration(task.durationMin ?? 30)
      setAssignee(task.assigneeId)
    } else {
      setTitle('')
      setDate(defaultDate)
      setTime('18:00')
      setDuration(30)
      setAssignee(s.members[0]?.id ?? '')
    }
    const day = task?.date ?? defaultDate
    setRep({ ...blankRepeat(day, task?.assigneeId ?? s.members[0]?.id ?? ''), time: task ? task.time ?? '' : '18:00', ...(repeat ? { every: 'week' as const } : {}) })
    setError('')
  }, [open, task, defaultDate])

  const close = () => { setTitle(''); setError(''); onClose() }
  const confirm = () => {
    if (!title.trim()) { setError('Escribe un título para la tarea.'); return }
    if (!date) { setError('Elige un día.'); return }
    if (rep.every !== 'none') {
      const bad = repeatError(rep, date)
      if (bad) { setError(bad); return }
      void addRoutine(buildRoutine(rep, { title: title.trim(), durationMin: duration, startDate: date }))
      // La tarea suelta pasa a ser el primer turno de la rutina.
      if (task) void deleteTask(task)
    } else if (task) {
      void updateTask(task, { title: title.trim(), date, time: time || undefined, durationMin: duration, assigneeId: assignee })
    } else {
      void addTask({ title: title.trim(), date, time: time || undefined, durationMin: duration, assigneeId: assignee })
    }
    close()
  }

  return (
    <Sheet open={open} title={task ? 'Editar tarea' : repeat ? 'Nueva rutina' : 'Nueva tarea'} onCancel={close} onConfirm={confirm} confirmLabel={task ? 'Guardar cambios' : 'Guardar tarea'}>
      <div className="group">
        <FormRow label="Título">
          <input id="nt-title" value={title} required autoComplete="off" enterKeyHint="done" aria-invalid={!!error} aria-describedby={error ? 'nt-err' : undefined} onChange={(e) => { setTitle(e.target.value); setError('') }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); confirm() } }} />
        </FormRow>
      </div>
      {error && <p id="nt-err" className="hint form-error" role="alert">{error}</p>}
      <div className="group" style={{ marginTop: 'var(--sp-6)' }}>
        <FormRow label={rep.every === 'none' ? 'Día' : 'Empieza el'}>
          <input id="nt-date" type="date" value={date} onChange={(e) => { const day = e.target.value; setDate(day); if (day && rep.every === 'none') setRep({ ...rep, weekdays: [weekdayOf(day)], monthDay: Number(day.slice(8)) }) }} />
        </FormRow>
        {rep.every === 'none' && <FormRow label="Hora"><input id="nt-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} /></FormRow>}
        <FormRow label="Minutos"><input id="nt-dur" type="number" min={5} step={5} value={duration} onChange={(e) => setDuration(Number(e.target.value) || 5)} /></FormRow>
      </div>
      <RepeatFields d={rep} set={(p) => { setRep({ ...rep, ...p }); setError('') }} members={s.members} startDate={date} allowNone />
      {rep.every === 'none' && <>
      <h4 className="ghead">Responsable</h4>
      <SegmentedControl label="Responsable" value={assignee} onChange={setAssignee} options={s.members.map((m) => ({ value: m.id, label: m.name }))} />
      </>}
      {task && <div style={{ margin: 'var(--sp-6) calc(var(--gutter) - var(--sp-2)) 0' }}><TextButton danger onClick={() => { void deleteTask(task); close() }}>Borrar tarea</TextButton></div>}
    </Sheet>
  )
}
