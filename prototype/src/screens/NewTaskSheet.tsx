import { useState, useEffect, useRef } from 'react'
import type { Task } from '../core/model'
import { blankRepeat, buildRoutine, repeatError, weekdayOf, type RepeatDraft } from '../core/repeat'
import { RepeatFields } from './RepeatFields'
import { Chip, ChipBar, Sheet, TextButton } from '../ui'
import { addRoutine, addTask, deleteTask, updateTask, useStore } from '../state/store'
import './NewTaskSheet.css'

function todayStr(): string {
  const d = new Date()
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

function tomorrowStr(): string {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

function nextSaturday(): string {
  const d = new Date()
  const sat = (6 - d.getDay() + 7) % 7 || 7
  d.setDate(d.getDate() + sat)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

export function NewTaskSheet({ open, onClose, defaultDate, task, repeat }: { open: boolean; onClose: () => void; defaultDate: string; task?: Task; repeat?: boolean }) {
  const s = useStore()
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(defaultDate)
  const [time, setTime] = useState('18:00')
  const [duration, setDuration] = useState(30)
  const durRef = useRef<HTMLInputElement>(null)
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

  const durations = [15, 30, 60, 90]
  const today = todayStr()
  const tomorrow = tomorrowStr()
  const saturday = nextSaturday()
  const dayShortcuts = [
    { label: 'Hoy', value: today },
    { label: 'Mañana', value: tomorrow },
    { label: 'Sábado', value: saturday },
  ]

  return (
    <Sheet open={open} title={task ? 'Editar tarea' : repeat ? 'Nueva rutina' : 'Nueva tarea'} onCancel={close} onConfirm={confirm} confirmLabel={task ? 'Guardar cambios' : 'Guardar tarea'}>
      <div className="nt-body">
        {/* Título */}
        <div className="nt-block nt-title-block">
          <input
            id="nt-title"
            className="nt-title-input"
            value={title}
            required
            autoComplete="off"
            enterKeyHint="done"
            aria-label="Título"
            aria-invalid={!!error}
            aria-describedby={error ? 'nt-err' : undefined}
            placeholder="¿Qué hay que hacer?"
            onChange={(e) => { setTitle(e.target.value); setError('') }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); confirm() } }}
          />
        </div>

        {error && <p id="nt-err" className="hint form-error nt-err" role="alert">{error}</p>}

        {/* Fecha y hora */}
        <div className="nt-block">
          <div className="nt-day-row">
            <ChipBar label="Día">
              {dayShortcuts.map((d) => (
                <Chip key={d.value} label={d.label} selected={date === d.value} onToggle={() => setDate(d.value)} />
              ))}
            </ChipBar>
            <input id="nt-date" type="date" value={date} onChange={(e) => { const day = e.target.value; setDate(day); if (day && rep.every === 'none') setRep({ ...rep, weekdays: [weekdayOf(day)], monthDay: Number(day.slice(8)) }) }} />
          </div>
          <div className="nt-time-dur">
            <label className="nt-field">
              <span>Hora</span>
              <input id="nt-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </label>
            <label className="nt-field">
              <span>Duración</span>
              <div className="nt-dur-chips">
                <ChipBar label="Duración">
                  {durations.map((d) => (
                    <Chip key={d} label={`${d}`} selected={duration === d} onToggle={() => setDuration(d)} />
                  ))}
                  {!durations.includes(duration) && (
                    <button
                      type="button"
                      className="chip nt-chip-otra"
                      aria-pressed
                      onClick={() => durRef.current?.focus()}
                    >
                      Otra
                    </button>
                  )}
                </ChipBar>
                {!durations.includes(duration) && (
                  <input ref={durRef} id="nt-dur" type="number" min={5} step={5} value={duration} onChange={(e) => setDuration(Number(e.target.value) || 5)} />
                )}
              </div>
            </label>
          </div>
        </div>

        {/* Responsable */}
        {rep.every === 'none' && (
          <div className="nt-block">
            <div className="nt-avatars" role="radiogroup" aria-label="Responsable">
              {s.members.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`nt-avatar${assignee === m.id ? ' nt-avatar-on' : ''}`}
                  role="radio"
                  aria-checked={assignee === m.id}
                  aria-label={m.name}
                  onClick={() => setAssignee(m.id)}
                >
                  <span className="nt-avatar-circle">{m.initial}</span>
                  <span className="nt-avatar-name">{m.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Repetición plegada */}
        <details className="nt-more" open={rep.every !== 'none'}>
          <summary className="nt-more-head">
            {rep.every === 'none' ? 'No se repite' : 'Se repite'}
          </summary>
          <div className="nt-more-body">
            <RepeatFields d={rep} set={(p) => { setRep({ ...rep, ...p }); setError('') }} members={s.members} startDate={date} allowNone />
          </div>
        </details>

        {task && <div className="nt-del"><TextButton danger onClick={() => { void deleteTask(task); close() }}>Borrar tarea</TextButton></div>}
      </div>
    </Sheet>
  )
}
