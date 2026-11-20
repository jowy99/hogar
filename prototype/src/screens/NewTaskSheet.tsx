import { useState } from 'react'
import { FormRow, SegmentedControl, Sheet } from '../ui'
import { addTask, useStore } from '../state/store'
import { shortDate } from '../state/dates'
import { useWeek } from '../state/week'

export function NewTaskSheet({ open, onClose, defaultDate }: { open: boolean; onClose: () => void; defaultDate: string }) {
  const s = useStore()
  const week = useWeek()
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(defaultDate)
  const [time, setTime] = useState('18:00')
  const [duration, setDuration] = useState(30)
  const [assignee, setAssignee] = useState(s.members[0]?.id ?? '')
  const [error, setError] = useState('')

  const days = date && !week.dates.includes(date) ? [date, ...week.dates] : week.dates

  const close = () => { setTitle(''); setError(''); onClose() }
  const confirm = () => {
    if (!title.trim()) { setError('Escribe un título para la tarea.'); return }
    void addTask({ title: title.trim(), date, time, durationMin: duration, assigneeId: assignee })
    close()
  }

  return (
    <Sheet open={open} title="Nueva tarea" onCancel={close} onConfirm={confirm} confirmLabel="Guardar tarea">
      <div className="group">
        <FormRow label="Título">
          <input id="nt-title" value={title} required autoComplete="off" enterKeyHint="done" aria-invalid={!!error} aria-describedby={error ? 'nt-err' : undefined} onChange={(e) => { setTitle(e.target.value); setError('') }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); confirm() } }} />
        </FormRow>
      </div>
      {error && <p id="nt-err" className="hint form-error" role="alert">{error}</p>}
      <div className="group" style={{ marginTop: 'var(--sp-6)' }}>
        <FormRow label="Día">
          <select id="nt-date" value={date} onChange={(e) => setDate(e.target.value)}>
            {days.map((d) => <option key={d} value={d}>{shortDate(d)}</option>)}
          </select>
        </FormRow>
        <FormRow label="Hora"><input id="nt-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} /></FormRow>
        <FormRow label="Minutos"><input id="nt-dur" type="number" min={5} step={5} value={duration} onChange={(e) => setDuration(Number(e.target.value) || 5)} /></FormRow>
      </div>
      <h4 className="ghead">Responsable</h4>
      <SegmentedControl label="Responsable" value={assignee} onChange={setAssignee} options={s.members.map((m) => ({ value: m.id, label: m.name }))} />
    </Sheet>
  )
}
