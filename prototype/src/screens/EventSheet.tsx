import { useEffect, useId, useState } from 'react'
import { FormRow, SegmentedControl, Sheet } from '../ui'
import type { Audience } from '../core/audience'
import type { CalendarEvent } from '../core/model'
import { addEvent, audienceMembers, ME, updateEvent, useStore } from '../state/store'
import { dayLabel } from '../state/dates'
import { useWeek } from '../state/week'

const AUDIENCE_OPTIONS: { value: 'onlyMe' | 'household' | 'roles' | 'accounts'; label: string }[] = [
  { value: 'onlyMe', label: 'Solo yo' },
  { value: 'household', label: 'Hogar' },
  { value: 'roles', label: 'Por rol' },
  { value: 'accounts', label: 'Personas' },
]

function defaultAudience(): Audience {
  return { household: false, roles: [], accounts: [], excluded: [], onlyMe: false }
}

function audienceToMode(a: Audience): 'onlyMe' | 'household' | 'roles' | 'accounts' {
  if (a.onlyMe) return 'onlyMe'
  if (a.household) return 'household'
  if (a.roles.length > 0) return 'roles'
  return 'accounts'
}

export function EventSheet({ open, event, defaultDate, onClose }: { open: boolean; event?: CalendarEvent; defaultDate: string; onClose: () => void }) {
  const s = useStore()
  const week = useWeek()
  const uid = useId()
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(defaultDate)
  const [start, setStart] = useState('18:00')
  const [end, setEnd] = useState('19:00')
  const [mode, setMode] = useState<'onlyMe' | 'household' | 'roles' | 'accounts'>('household')
  const [showAdults, setShowAdults] = useState(true)
  const [showMinors, setShowMinors] = useState(false)
  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([])
  const [excluded, setExcluded] = useState<string[]>([])
  const [error, setError] = useState('')

  const days = date && !week.dates.includes(date) ? [date, ...week.dates] : week.dates

  const members = audienceMembers(s).filter((m) => m.id !== ME)

  useEffect(() => {
    if (!open) return
    if (event) {
      setTitle(event.title)
      setDate(event.date)
      setStart(event.start)
      setEnd(event.end)
      setMode(audienceToMode(event.audience))
      setShowAdults(event.audience.roles.includes('admin') || event.audience.roles.includes('adult'))
      setShowMinors(event.audience.roles.includes('minor'))
      setSelectedAccounts([...event.audience.accounts])
      setExcluded([...event.audience.excluded])
    } else {
      setTitle('')
      setDate(defaultDate)
      setStart('18:00')
      setEnd('19:00')
      setMode('household')
      setShowAdults(true)
      setShowMinors(false)
      setSelectedAccounts([])
      setExcluded([])
    }
    setError('')
  }, [open, event, defaultDate])

  const toggleExcluded = (id: string) => {
    setExcluded((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])
  }

  const toggleAccount = (id: string) => {
    setSelectedAccounts((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])
  }

  const buildAudience = (): Audience => {
    const base = defaultAudience()
    switch (mode) {
      case 'onlyMe':
        return { ...base, onlyMe: true }
      case 'household':
        return { ...base, household: true, excluded }
      case 'roles': {
        const roles: Audience['roles'] = []
        if (showAdults) roles.push('adult', 'admin')
        if (showMinors) roles.push('minor')
        return { ...base, roles, excluded }
      }
      case 'accounts':
        return { ...base, accounts: selectedAccounts }
      default:
        return base
    }
  }

  const save = () => {
    if (!title.trim()) { setError('Escribe el título del evento.'); document.getElementById(`${uid}-title`)?.focus(); return }
    if (end <= start) { setError('La hora de fin debe ser posterior a la de inicio.'); document.getElementById(`${uid}-end`)?.focus(); return }
    if (mode === 'roles' && !showAdults && !showMinors) { setError('Elige al menos un rol.'); document.querySelector<HTMLInputElement>(`#${CSS.escape(uid)}-roles input`)?.focus(); return }
    if (mode === 'accounts' && selectedAccounts.length === 0) { setError('Elige al menos una persona.'); document.querySelector<HTMLInputElement>(`#${CSS.escape(uid)}-accounts input`)?.focus(); return }

    const audience = buildAudience()
    const data = { title: title.trim(), date, start, end, audience }

    if (event) {
      void updateEvent(event, data)
    } else {
      void addEvent(data)
    }
    onClose()
  }

  return (
    <Sheet open={open} title={event ? 'Editar evento' : 'Nuevo evento'} onCancel={onClose} onConfirm={save} confirmLabel="Guardar evento">
      {error && <p id={`${uid}-err`} className="hint form-error" role="alert">{error}</p>}
      <div className="group">
        <FormRow label="Título">
          <input id={`${uid}-title`} value={title} aria-invalid={!!error && !title.trim()} aria-describedby={error ? `${uid}-err` : undefined} autoComplete="off" onChange={(e) => { setTitle(e.target.value); setError('') }} />
        </FormRow>
        <FormRow label="Día">
          <select id={`${uid}-date`} value={date} aria-describedby={error ? `${uid}-err` : undefined} onChange={(e) => { setDate(e.target.value); setError('') }}>
            {days.map((d) => <option key={d} value={d}>{dayLabel(d)}</option>)}
          </select>
        </FormRow>
        <FormRow label="Empieza">
          <input id={`${uid}-start`} type="time" value={start} onChange={(e) => { setStart(e.target.value); setError('') }} />
        </FormRow>
        <FormRow label="Termina">
          <input id={`${uid}-end`} type="time" value={end} onChange={(e) => { setEnd(e.target.value); setError('') }} />
        </FormRow>
      </div>
      <h4 className="ghead">Quién lo ve</h4>
      <SegmentedControl label="Quién lo ve" value={mode} onChange={(v) => { setMode(v); setError('') }} options={AUDIENCE_OPTIONS} />
      {mode === 'onlyMe' && (
        <p className="hint">Solo tú verás este evento.</p>
      )}
      {mode === 'household' && (
        <fieldset className="plain">
          <legend className="ghead">Excepto</legend>
          <div className="group">
          {members.map((m) => (
            <label className="frow" key={m.id}>
              <span>{m.name}</span>
              <input type="checkbox" checked={excluded.includes(m.id)} onChange={() => toggleExcluded(m.id)} />
            </label>
          ))}
        </div></fieldset>
      )}
      {mode === 'roles' && (
        <>
          <fieldset className="plain" id={`${uid}-roles`}>
            <legend className="ghead">Roles</legend>
            <div className="group">
            <label className="frow">
              <span>Adultos</span>
              <input type="checkbox" checked={showAdults} onChange={(e) => setShowAdults(e.target.checked)} />
            </label>
            <label className="frow">
              <span>Menores</span>
              <input type="checkbox" checked={showMinors} onChange={(e) => setShowMinors(e.target.checked)} />
            </label>
          </div></fieldset>
          <fieldset className="plain">
            <legend className="ghead">Excepto</legend>
            <div className="group">
            {members.map((m) => (
              <label className="frow" key={m.id}>
                <span>{m.name}</span>
                <input type="checkbox" checked={excluded.includes(m.id)} onChange={() => toggleExcluded(m.id)} />
              </label>
            ))}
          </div></fieldset>
        </>
      )}
      {mode === 'accounts' && (
        <fieldset className="plain" id={`${uid}-accounts`}>
          <legend className="ghead">Personas</legend>
          <div className="group">
          {members.map((m) => (
            <label className="frow" key={m.id}>
              <span>{m.name}</span>
              <input type="checkbox" checked={selectedAccounts.includes(m.id)} onChange={() => toggleAccount(m.id)} />
            </label>
          ))}
        </div></fieldset>
      )}
    </Sheet>
  )
}
