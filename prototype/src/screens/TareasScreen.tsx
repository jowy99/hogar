import { useState } from 'react'
import type { Task } from '../core/model'
import { EmptyState, GroupedSection, HeaderButton, LargeTitleHeader, QuickAdd, SegmentedControl } from '../ui'
import './columns.css'
import { addTask, ME, useStore } from '../state/store'
import { NewTaskSheet } from './NewTaskSheet'
import { TODAY } from '../state/dates'
import { TaskRow } from './HoyScreen'
import { RutinasView } from './RutinasView'
import { FairSharePanel } from './FairSharePanel'

type View = 'pendientes' | 'hechas' | 'rutinas' | 'reparto'

export function TareasScreen() {
  const s = useStore()
  const [view, setView] = useState<View>('pendientes')
  const [sheet, setSheet] = useState(false)
  const [editing, setEditing] = useState<Task | undefined>()
  const canEdit = s.members.find((m) => m.id === ME)?.role !== 'menor'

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
            <div className="cols">
              {s.members.map((member) => {
                const tasks = byAssignee(filtered).get(member.id) ?? []
                if (tasks.length === 0) return null
                return (
                  <GroupedSection key={member.id} header={member.name} area="tareas">
                    {[...tasks].sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '99').localeCompare(b.time ?? '99')).map((t) => <TaskRow key={t.id} task={t} s={s} hideWho showDate onEdit={canEdit ? setEditing : undefined} />)}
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
