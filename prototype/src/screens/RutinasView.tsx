import { useState } from 'react'
import './RutinasView.css'
import { ME, acceptSwap, cancelSwap, rejectSwap, routineTurns, useStore, type RoutineTurn } from '../state/store'
import { dayLabel, TODAY } from '../state/dates'
import { useWeek } from '../state/week'
import { GroupedSection, ListRow, TextButton, WeekNav } from '../ui'
import './columns.css'
import { PlannerSheet } from './PlannerSheet'
import { TurnSheet } from './TurnSheet'
import { TurnRow } from './TurnRow'
import { NewTaskSheet } from './NewTaskSheet'
import { SwapSheet } from './SwapSheet'
import type { Routine, Swap } from '../core/model'

export function RutinasView() {
  const s = useStore()
  const [planOpen, setPlanOpen] = useState(false)
  const [sel, setSel] = useState<{ routine: Routine; date: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [swapId, setSwapId] = useState<string | null>(null)

  const week = useWeek()
  const [editing, setEditing] = useState<RoutineTurn | null>(null)
  const [creating, setCreating] = useState(false)
  const canEdit = s.members.find((m) => m.id === ME)?.role !== 'menor'

  const turns = routineTurns(s, week.dates[0], week.dates[6])

  const name = (id: string | null) => s.members.find((m) => m.id === id)?.name ?? 'Sin asignar'

  const requests = s.swaps.filter((w) => w.to === ME && w.status === 'proposed')
  const proposals = s.swaps.filter((w) => w.from === ME && w.status === 'proposed')

  const byDate = new Map<string, typeof turns>()
  for (const t of turns) {
    const list = byDate.get(t.occurrence.date) ?? []
    list.push(t)
    byDate.set(t.occurrence.date, list)
  }

  const handleAccept = async (sw: Swap) => {
    setSwapId(sw.id)
    const reason = await acceptSwap(sw)
    setSwapId(null)
    if (reason) {
      setError(reason)
    }
  }

  const handleReject = (sw: Swap) => {
    void rejectSwap(sw)
  }

  const handleCancel = (sw: Swap) => {
    void cancelSwap(sw)
  }

  const handleCeder = (routine: Routine, date: string) => {
    setError(null)
    setSel({ routine, date })
  }

  return (
    <>
      <div className="toolbar-actions">{canEdit && <TextButton onClick={() => setCreating(true)}>Nueva rutina</TextButton>}<TextButton onClick={() => setPlanOpen(true)}>Proponer horarios</TextButton></div>
      <NewTaskSheet open={creating} repeat onClose={() => setCreating(false)} defaultDate={TODAY} />
      <TurnSheet turn={editing} onClose={() => setEditing(null)} />
      <PlannerSheet open={planOpen} onClose={() => setPlanOpen(false)} />
      {error && <p className="hint form-error" role="alert">{error}</p>}
      {requests.length > 0 && (
        <GroupedSection header="Te piden un relevo" area="tareas">
          {requests.map((w) => {
            const turn = turns.find((t) => t.routine.id === w.occurrence.routineId && t.occurrence.date === w.occurrence.date)
            if (!turn) return null
            const compensacion = w.compensation ? ` a cambio de tu turno del ${dayLabel(w.compensation.date)}` : ''
            return (
              <ListRow
                key={w.id}
                title={`${turn.routine.title} · ${dayLabel(turn.occurrence.date)}`}
                subtitle={`${name(w.from)} te lo cede${compensacion}`}
                swipeActions={[]}
                menuItems={[]}
                trailing={
                  <span className="taste-actions">
                    <TextButton onClick={() => void handleAccept(w)}>
                      {swapId === w.id ? 'Aceptando…' : 'Aceptar'}
                    </TextButton>
                    <TextButton onClick={() => handleReject(w)}>
                      Rechazar
                    </TextButton>
                  </span>
                }
              />
            )
          })}
        </GroupedSection>
      )}

      {proposals.length > 0 && (
        <GroupedSection header="Tus propuestas" area="tareas">
          {proposals.map((w) => {
            const turn = turns.find((t) => t.routine.id === w.occurrence.routineId && t.occurrence.date === w.occurrence.date)
            if (!turn) return null
            return (
              <ListRow
                key={w.id}
                title={`${turn.routine.title} · ${dayLabel(turn.occurrence.date)}`}
                subtitle={`Esperando a ${name(w.to)}`}
                swipeActions={[]}
                menuItems={[]}
                trailing={
                  <span className="taste-actions">
                    <TextButton danger onClick={() => handleCancel(w)}>
                      Retirar
                    </TextButton>
                  </span>
                }
              />
            )
          })}
        </GroupedSection>
      )}

      <WeekNav />

      <div className="cols">
        {week.dates.map((d) => {
          const dayTurns = byDate.get(d)
          if (!dayTurns || dayTurns.length === 0) return null
          return (
            <GroupedSection key={d} header={dayLabel(d)} area="tareas">
              {dayTurns.map((t) => (
                <TurnRow key={t.occurrence.occurrenceId} turn={t} s={s} onEdit={canEdit ? setEditing : undefined} onYield={t.occurrence.assignee === ME ? () => handleCeder(t.routine, t.occurrence.date) : undefined} note={[t.occurrence.assignee && name(t.occurrence.assignee), t.occurrence.swappedBy && `cubre a ${name(t.occurrence.swappedBy)}`].filter(Boolean).join(' · ')} />
              ))}
            </GroupedSection>
          )
        })}
      </div>

      <p className="hint">Ceder un turno no deja deuda. Un intercambio cambia dos turnos concretos y necesita que la otra persona acepte.</p>

      <SwapSheet
        open={!!sel}
        routine={sel?.routine}
        date={sel?.date}
        onClose={() => { setSel(null); setError(null) }}
      />
    </>
  )
}
