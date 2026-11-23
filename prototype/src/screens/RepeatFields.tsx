import { FormRow, SegmentedControl, Stepper } from '../ui'
import { WEEKDAYS, type Every, type RepeatDraft, type Who } from '../core/repeat'
import type { Member } from '../core/model'
import './RepeatFields.css'

/** Cómo se repite, a qué hora y quién. Con «No se repite» solo se ve la primera fila. */
export function RepeatFields({ d, set, members, startDate, allowNone }: { d: RepeatDraft; set: (patch: Partial<RepeatDraft>) => void; members: Member[]; startDate: string; allowNone: boolean }) {
  const unit = d.every === 'day' ? (d.interval === 1 ? 'día' : 'días') : d.every === 'week' ? (d.interval === 1 ? 'semana' : 'semanas') : d.interval === 1 ? 'mes' : 'meses'
  const sorted = [...d.weekdays].sort((a, b) => a - b)
  const toggleDay = (w: number) => set({ weekdays: d.weekdays.includes(w) ? d.weekdays.filter((x) => x !== w) : [...d.weekdays, w] })
  const togglePerson = (id: string) => set({ people: d.people.includes(id) ? d.people.filter((x) => x !== id) : [...d.people, id] })
  const who: { value: Who; label: string }[] = [
    { value: 'fixed', label: 'Siempre la misma' }, { value: 'rotating', label: 'Por turnos' },
    ...(d.every === 'week' ? [{ value: 'weekday' as const, label: 'Según el día' }] : []), { value: 'voluntary', label: 'Quien pueda' },
  ]

  return (
    <>
      <div className="group rep-first">
        <FormRow label="Repetir">
          <select id="rp-every" value={d.every} onChange={(e) => { const every = e.target.value as Every; set({ every, who: every !== 'week' && d.who === 'weekday' ? 'fixed' : d.who }) }}>
            {allowNone && <option value="none">No se repite</option>}
            <option value="day">Por días</option>
            <option value="week">Por días de la semana</option>
            <option value="month">Por meses</option>
          </select>
        </FormRow>
        {d.every !== 'none' && (
          <div className="frow rep-row"><span>Cada</span><Stepper label="Intervalo" value={d.interval} min={1} max={8} unit={unit} onChange={(interval) => set({ interval })} /></div>
        )}
        {d.every === 'month' && (
          <FormRow label="Día del mes"><input id="rp-mday" type="number" min={1} max={31} value={d.monthDay} onChange={(e) => set({ monthDay: Number(e.target.value) })} /></FormRow>
        )}
      </div>

      {d.every === 'week' && (
        <fieldset className="rep-days">
          <legend>Días</legend>
          {WEEKDAYS.map((name, w) => (
            <button tabIndex={0} key={w} type="button" className="rep-day" aria-pressed={d.weekdays.includes(w)} aria-label={name} onClick={() => toggleDay(w)}>{'LMXJVSD'[w]}</button>
          ))}
        </fieldset>
      )}

      {d.every !== 'none' && (
        <>
          <div className="group rep-block">
            <FormRow label="Hora"><input id="rp-time" type="time" value={d.time} onChange={(e) => set({ time: e.target.value })} /></FormRow>
            {d.every === 'week' && sorted.length > 1 && (
              <label className="frow"><span>Hora distinta según el día</span><input type="checkbox" checked={d.perDayTime} onChange={(e) => set({ perDayTime: e.target.checked, times: e.target.checked ? Object.fromEntries(sorted.map((w) => [w, d.times[w] ?? d.time])) : {} })} /></label>
            )}
            {d.every === 'week' && d.perDayTime && sorted.map((w) => (
              <FormRow key={w} label={WEEKDAYS[w][0].toUpperCase() + WEEKDAYS[w].slice(1)}><input type="time" aria-label={`Hora del ${WEEKDAYS[w]}`} value={d.times[w] ?? d.time} onChange={(e) => set({ times: { ...d.times, [w]: e.target.value } })} /></FormRow>
            ))}
          </div>
          <p className="hint">Deja la hora vacía si da igual cuándo.</p>

          <h4 className="ghead">Quién la hace</h4>
          <div className="rep-who" role="radiogroup" aria-label="Quién la hace">
            {who.map((o) => (
              <label key={o.value} className="rep-opt"><input type="radio" name="rp-who" checked={d.who === o.value} onChange={() => set({ who: o.value })} />{o.label}</label>
            ))}
          </div>
          {d.who === 'fixed' && members.length > 0 && (
            <SegmentedControl label="Responsable" value={d.people[0] ?? ''} onChange={(id) => set({ people: [id] })} options={members.map((m) => ({ value: m.id, label: m.name }))} />
          )}
          {(d.who === 'rotating' || d.who === 'voluntary') && (
            <fieldset className="rep-people">
              <legend>{d.who === 'rotating' ? 'Toca en el orden de los turnos' : 'Quién puede hacerla'}</legend>
              {members.map((m) => {
                const i = d.people.indexOf(m.id)
                return (
                  <button tabIndex={0} key={m.id} type="button" className="chip" aria-pressed={i >= 0} onClick={() => togglePerson(m.id)}>
                    {d.who === 'rotating' && i >= 0 && <><span aria-hidden="true">{i + 1}.&nbsp;</span><span className="vh">turno {i + 1}: </span></>}{m.name}
                  </button>
                )
              })}
            </fieldset>
          )}
          {d.who === 'weekday' && (
            <div className="group rep-block">
              {sorted.map((w) => (
                <FormRow key={w} label={WEEKDAYS[w][0].toUpperCase() + WEEKDAYS[w].slice(1)}>
                  <select aria-label={`Responsable del ${WEEKDAYS[w]}`} value={d.byWeekday[w] ?? ''} onChange={(e) => set({ byWeekday: { ...d.byWeekday, [w]: e.target.value } })}>
                    <option value="">Elige</option>
                    {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </FormRow>
              ))}
            </div>
          )}
          <div className="group rep-block">
            <FormRow label="Termina el"><input id="rp-end" type="date" min={startDate} value={d.endDate} onChange={(e) => set({ endDate: e.target.value })} /></FormRow>
          </div>
          <p className="hint">Sin fecha, no termina.</p>
        </>
      )}
    </>
  )
}
