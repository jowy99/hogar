import { useState } from 'react'
import type { Task } from '../core/model'
import { EmptyState, GroupedSection, HeaderButton, LargeTitleHeader, ListRow, QuickAdd, SegmentedControl, useDragZone } from '../ui'
import './columns.css'
import { addTask, ME, routineTurns, turnDone, updateTask, useStore, type RoutineTurn } from '../state/store'
import { NewTaskSheet } from './NewTaskSheet'
import { addDays, TODAY } from '../state/dates'
import { TaskRow } from './HoyScreen'
import { TurnRow } from './TurnRow'
import { TurnSheet } from './TurnSheet'
import { RutinasView } from './RutinasView'
import { FairSharePanel } from './FairSharePanel'

type View = 'pendientes' | 'hechas' | 'rutinas' | 'reparto'

export function TareasScreen() {
  const s = useStore()
  const [view, setView] = useState<View>('pendientes')
  const [sheet, setSheet] = useState(false)
  const [editing, setEditing] = useState<Task | undefined>()
  const [turn, setTurn] = useState<RoutineTurn | null>(null)
  // Turnos de rutinas de hoy y mañana: más allá se ven en «Rutinas» y aquí solo harían ruido.
  const turns = routineTurns(s, TODAY, addDays(TODAY, 1)).filter((t) => !turnDone(s, t))
  const canEdit = s.members.find((m) => m.id === ME)?.role !== 'menor'
  const pendientesZone = useDragZone<HTMLDivElement>(({ id, target }) => { const t = s.tasks.find((x) => x.id === id); if (t && t.assigneeId !== target) void updateTask(t, { assigneeId: target }) }, canEdit)

  const count = s.tasks.filter((t) => (view === 'pendientes' ? !t.done : t.done)).length

  const byAssignee = (tasks: Task[]) => {
    const map = new Map<string, Task[]>()
    for (const t of tasks) {
      const list = map.get(t.assigneeId) ?? []
      list.push(t)
      map.set(t.assigneeId, list)
    }
    return map
  }

  const filtered = s.tasks.filter((t) => (view === 'pendientes' ? !t.done : t.done))

  return (
    <>
      <LargeTitleHeader
        title="Tareas"
        subtitle={
          view === 'rutinas'
            ? 'Turnos de esta semana'
            : view === 'reparto'
              ? 'Minutos por persona'
              : view === 'hechas'
                ? `${count} hechas`
                : `${count} pendientes`
        }
        actions={canEdit && <HeaderButton label="Añadir" hidden={{ after: 'tarea' }} onClick={() => setSheet(true)} strong />}
      />
      {canEdit && view === 'pendientes' && <QuickAdd placeholder="Añadir tarea para hoy" what="tarea" onAdd={(t) => { const title = t.trim(); if (title) void addTask({ title, date: TODAY, assigneeId: s.members.find((m) => m.id === ME)?.id ?? s.members[0]?.id ?? ME }); return title || null }} onDetails={() => setSheet(true)} />}
      <TurnSheet turn={turn} onClose={() => setTurn(null)} />
      <NewTaskSheet open={sheet || !!editing} task={editing} onClose={() => { setSheet(false); setEditing(undefined) }} defaultDate={TODAY} />
      <SegmentedControl
        label="Vista"
        value={view}
        onChange={(v) => setView(v as View)}
        options={[
          { value: 'pendientes', label: 'Pendientes' },
          { value: 'hechas', label: 'Hechas' },
          { value: 'rutinas', label: 'Rutinas' },
          { value: 'reparto', label: 'Reparto' },
        ]}
      />
      {view === 'rutinas' ? (
        <RutinasView />
      ) : view === 'reparto' ? (
        <FairSharePanel />
      ) : filtered.length === 0 ? (
        <EmptyState text={view === 'pendientes' ? 'No hay tareas pendientes.' : 'No hay tareas hechas.'} />
      ) : (
        <>
          {view === 'pendientes' ? (
            <div className="cols" ref={pendientesZone}>
              {s.members.map((member) => {
                const tasks = byAssignee(filtered).get(member.id) ?? []
                const mine = turns.filter((t) => t.occurrence.assignee === member.id)
                return (
                  <GroupedSection key={member.id} header={member.name} area="tareas" drop={member.id} accept="task">
                    {tasks.length + mine.length === 0 ? (
                      <ListRow title="Sin tareas" />
                    ) : (
                      [...tasks].sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '99').localeCompare(b.time ?? '99')).map((t) => <TaskRow key={t.id} task={t} s={s} hideWho showDate onEdit={canEdit ? setEditing : undefined} />)
                    )}
                    {mine.map((t) => <TurnRow key={t.occurrence.occurrenceId} turn={t} s={s} showDate hideWho onEdit={canEdit ? setTurn : undefined} />)}
                  </GroupedSection>
                )
              })}
            </div>
          ) : (
            <GroupedSection header="Hechas" area="tareas">
              {[...filtered].sort((a, b) => b.date.localeCompare(a.date)).map((t) => <TaskRow key={t.id} task={t} s={s} showDate onEdit={canEdit ? setEditing : undefined} />)}
            </GroupedSection>
          )}
        </>
      )}
    </>
  )
}
