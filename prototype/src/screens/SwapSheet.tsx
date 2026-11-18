import { useEffect, useState } from 'react'
import { ME, proposeSwap, useStore } from '../state/store'
import { dayLabel } from '../state/dates'
import { useWeek } from '../state/week'
import { routineTurns, type RoutineTurn } from '../state/store'
import { FormRow, SegmentedControl, Sheet } from '../ui'
import type { Routine } from '../core/model'

export function SwapSheet({ open, routine, date, onClose }: { open: boolean; routine?: Routine; date?: string; onClose: () => void }) {
  const s = useStore()
  const week = useWeek()
  const [to, setTo] = useState('')
  const [tipo, setTipo] = useState<'gift' | 'swap'>('gift')
  const [compDate, setCompDate] = useState('')
  const [error, setError] = useState<string | null>(null)

  const miembros = s.members.filter((m) => m.id !== ME)

  useEffect(() => {
    if (open) {
      setTo('')
      setTipo('gift')
      setCompDate('')
      setError(null)
    }
  }, [open])

  const turnosPara = (memberId: string): RoutineTurn[] => {
    if (!routine || !memberId) return []
    return routineTurns(s, week.dates[0], week.dates[6]).filter(
      (t) => t.routine.id === routine.id && t.occurrence.assignee === memberId,
    )
  }

  const opcionesComp = turnosPara(to)

  const onSave = () => {
    if (!to) {
      setError('Elige a quién cedes el turno.')
      return
    }
    if (tipo === 'swap' && !compDate) {
      setError('Elige el turno que recibes a cambio.')
      return
    }
    setError(null)
    if (!routine || !date) return
    void proposeSwap(routine, date, to, tipo === 'swap' ? compDate : null)
    onClose()
  }

  if (!routine || !date) return null

  return (
    <Sheet
      open={open}
      title="Ceder turno"
      confirmLabel="Proponer relevo"
      onConfirm={onSave}
      onCancel={onClose}
    >
      {error && <p className="hint form-error" role="alert">{error}</p>}
      <p className="hint">{routine.title} · {dayLabel(date)}</p>

      <div className="group">
        <FormRow label="A quién">
          <select value={to} onChange={(e) => { setTo(e.target.value); setError(null) }}>
            <option value="">—</option>
            {miembros.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </FormRow>

      </div>

      <h4 className="ghead">Tipo</h4>
      <SegmentedControl
          label="Tipo"
          value={tipo}
          onChange={(v) => setTipo(v as 'gift' | 'swap')}
          options={[
            { value: 'gift', label: 'Sin deuda' },
            { value: 'swap', label: 'Intercambio' },
          ]}
        />

      {tipo === 'swap' && (
        <>
          <div className="group perfil-field">
          <FormRow label="A cambio de su turno del">
            <select
              value={compDate}
              onChange={(e) => { setCompDate(e.target.value); setError(null) }}
            >
              <option value="">—</option>
              {opcionesComp.map((t) => (
                <option key={t.occurrence.date} value={t.occurrence.date}>
                  {dayLabel(t.occurrence.date)}
                </option>
              ))}
            </select>
          </FormRow>
          </div>
          {to && opcionesComp.length === 0 && (
            <p className="hint">Esa persona no tiene turnos de esta rutina esta semana.</p>
          )}
        </>
      )}

    </Sheet>
  )
}
