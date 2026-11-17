import type { AppState } from './store'
import type { Task } from '../core/model'
import { routineTurns, addTask, updateTask } from './store'
import { WEEK, TODAY } from './dates'
import { plan } from '../core/planner'
import { buildPlannerRequest, toIso, fromIso } from '../core/plannerInput'

export interface PlanItem {
  occurrenceId: string
  title: string
  date: string
  time: string
  durationMin: number
  accountId: string
  name: string
  reason: string
  kept: boolean
}

export interface PlanGap {
  occurrenceId: string
  title: string
  date: string
  reason: string
}

function previousTaskFor(
  s: AppState,
  routineTitle: string,
  date: string,
): Task | undefined {
  return s.tasks.find(
    t => t.title === routineTitle && t.date === date,
  )
}

export function cleaningPlan(s: AppState): { items: PlanItem[]; gaps: PlanGap[] } {
  const turns = routineTurns(s, TODAY, WEEK[6])

  // Mapa simplificado: occurrenceId → Task
  const previousTask = new Map<string, Task>()
  for (const turn of turns) {
    const task = previousTaskFor(s, turn.routine.title, turn.occurrence.date)
    if (task) {
      previousTask.set(turn.occurrence.occurrenceId, task)
    }
  }

  // Tareas que ocupan (excluir las del plan anterior)
  const occupiedTaskIds = new Set<string>()
  for (const task of previousTask.values()) {
    occupiedTaskIds.add(task.id)
  }
  const freeTasks = s.tasks.filter(t => !occupiedTaskIds.has(t.id))

  const names: Record<string, string> = {}
  for (const m of s.members) {
    names[m.id] = m.name
  }

  const req = buildPlannerRequest({
    weekStart: WEEK[0],
    timeZone: 'Europe/Madrid',
    memberIds: s.members.map(m => m.id),
    events: s.events,
    tasks: freeTasks,
    turns,
  })

  const previous: { occurrenceId: string; accountId: string; start: string }[] = []
  for (const [occId, task] of previousTask) {
    previous.push({
      occurrenceId: occId,
      accountId: task.assigneeId,
      start: toIso(task.date, task.time ?? ''),
    })
  }

  const { proposals, unassigned } = plan(req, names, previous)

  const items: PlanItem[] = []
  for (const p of proposals) {
    const turn = turns.find(t => t.occurrence.occurrenceId === p.occurrenceId)
    if (!turn) continue
    const { date, time } = fromIso(p.start)
    const kept = p.reason === 'Se mantiene el plan anterior'
    const name = names[p.accountId] ?? p.accountId
    let reason = p.reason
    if (turn.routine.assignment.mode === 'rotating') {
      if (turn.occurrence.swappedBy != null) {
        reason = `Cubre ${name} por un relevo`
      } else if (reason.startsWith('Turno fijo de ')) {
        reason = `Le toca a ${name} por rotación`
      }
    }
    items.push({
      occurrenceId: p.occurrenceId,
      title: turn.routine.title,
      date,
      time,
      durationMin: turn.routine.durationMin,
      accountId: p.accountId,
      name,
      reason,
      kept,
    })
  }

  const gaps: PlanGap[] = []
  for (const u of unassigned) {
    const turn = turns.find(t => t.occurrence.occurrenceId === u.occurrenceId)
    if (!turn) continue
    gaps.push({
      occurrenceId: u.occurrenceId,
      title: turn.routine.title,
      date: turn.occurrence.date,
      reason: u.reason,
    })
  }

  return { items, gaps }
}

export async function applyCleaningPlan(s: AppState, items: PlanItem[]): Promise<void> {
  const turns = routineTurns(s, TODAY, WEEK[6])

  for (const item of items) {
    if (item.kept) continue

    const turn = turns.find(t => t.occurrence.occurrenceId === item.occurrenceId)
    if (!turn) continue

    const existing = previousTaskFor(s, turn.routine.title, turn.occurrence.date)

    if (existing) {
      await updateTask(existing, { time: item.time, assigneeId: item.accountId, durationMin: item.durationMin })
    } else {
      await addTask({ title: item.title, date: item.date, time: item.time, durationMin: item.durationMin, assigneeId: item.accountId })
    }
  }
}
