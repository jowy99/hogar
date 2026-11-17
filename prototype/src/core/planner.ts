export interface PlannerRequest {
  week: string
  timeZone: string
  availability: { accountId: string; start: string; end: string }[]
  tasks: {
    occurrenceId: string
    durationMin: number
    deadline: string
    window?: { start: string; end: string }
    fixedAccountId?: string
    candidates?: string[]
    version: number
  }[]
}

export interface Proposal {
  occurrenceId: string
  accountId: string
  start: string
  end: string
  reason: string
  revision: number
}

export interface PlannerResponse {
  proposals: Proposal[]
  unassigned: { occurrenceId: string; reason: string }[]
}

export type PreviousPlan = {
  occurrenceId: string
  accountId: string
  start: string
}[]

type Gap = { startMs: number; endMs: number; inWindow: boolean }
type Assignment = { accountId: string; startMs: number; durationMin: number }

function sortTasks(tasks: PlannerRequest['tasks']) {
  return [...tasks].sort((a, b) => {
    const aFixed = a.fixedAccountId ? 0 : 1
    const bFixed = b.fixedAccountId ? 0 : 1
    if (aFixed !== bFixed) return aFixed - bFixed
    const da = Date.parse(a.deadline)
    const db = Date.parse(b.deadline)
    if (da !== db) return da - db
    if (b.durationMin !== a.durationMin) return b.durationMin - a.durationMin
    return a.occurrenceId < b.occurrenceId ? -1 : a.occurrenceId > b.occurrenceId ? 1 : 0
  })
}

function getEligible(task: PlannerRequest['tasks'][number], allAccounts: string[]): string[] {
  if (task.fixedAccountId) return [task.fixedAccountId]
  if (task.candidates) return task.candidates
  return allAccounts
}

function freeSegments(
  blocks: { start: string; end: string }[],
  taken: Assignment[],
  durationMin: number,
  deadlineMs: number,
  clip?: { startMs: number; endMs: number },
): { startMs: number; endMs: number }[] {
  const raw: { startMs: number; endMs: number }[] = []
  for (const block of blocks) {
    let bStart = Date.parse(block.start)
    let bEnd = Date.parse(block.end)
    if (clip) {
      if (bStart < clip.startMs) bStart = clip.startMs
      if (bEnd > clip.endMs) bEnd = clip.endMs
    }
    if (bStart >= bEnd) continue

    const overlap = taken
      .map((t) => ({ startMs: t.startMs, endMs: t.startMs + t.durationMin * 60000 }))
      .filter((t) => t.endMs > bStart && t.startMs < bEnd)
      .sort((a, b) => a.startMs - b.startMs)

    let cursor = bStart
    for (const t of overlap) {
      if (t.startMs > cursor) {
        const gapEnd = Math.min(t.startMs, deadlineMs)
        if (gapEnd > cursor) {
          raw.push({ startMs: cursor, endMs: gapEnd })
        }
      }
      if (t.endMs > cursor) cursor = t.endMs
    }
    {
      const gapEnd = Math.min(bEnd, deadlineMs)
      if (gapEnd > cursor) {
        raw.push({ startMs: cursor, endMs: gapEnd })
      }
    }
  }

  const minMs = durationMin * 60000
  return raw
    .filter((s) => s.endMs - s.startMs >= minMs)
    .sort((a, b) => a.startMs - b.startMs)
}

function calcFreeGaps(
  blocks: { start: string; end: string }[],
  durationMin: number,
  deadlineMs: number,
  window: { start: string; end: string } | undefined,
  taken: Assignment[],
): Gap[] {
  if (!window) {
    return freeSegments(blocks, taken, durationMin, deadlineMs, undefined).map(
      (s) => ({ ...s, inWindow: false }),
    )
  }

  const clip = { startMs: Date.parse(window.start), endMs: Date.parse(window.end) }
  let result = freeSegments(blocks, taken, durationMin, deadlineMs, clip).map(
    (s) => ({ ...s, inWindow: true }),
  )

  if (result.length === 0) {
    const fallback = freeSegments(blocks, taken, durationMin, deadlineMs, undefined).map(
      (s) => ({ ...s, inWindow: false }),
    )
    if (fallback.length > 0) result = fallback
  }

  return result
}

function bestGapFor(gaps: Gap[]): Gap | null {
  const inWindow = gaps.filter((g) => g.inWindow)
  return inWindow[0] ?? gaps[0] ?? null
}

export function plan(
  req: PlannerRequest,
  names: Record<string, string>,
  previous: PreviousPlan = [],
): PlannerResponse {
  const sorted = sortTasks(req.tasks)
  const prevMap = new Map(previous.map((p) => [p.occurrenceId, p]))
  const availMap = new Map<string, { start: string; end: string }[]>()
  for (const a of req.availability) {
    const list = availMap.get(a.accountId) ?? []
    list.push({ start: a.start, end: a.end })
    availMap.set(a.accountId, list)
  }

  const proposals: Proposal[] = []
  const unassigned: PlannerResponse['unassigned'] = []
  const assignedMin = new Map<string, number>()
  const taken: Assignment[] = []

  for (const task of sorted) {
    const deadlineMs = Date.parse(task.deadline)
    const eligible = getEligible(task, [...availMap.keys()])
    const name = names[eligible[0]] ?? 'otra persona'

    const personGaps: { accountId: string; gap: Gap }[] = []
    for (const acc of eligible) {
      const blocks = availMap.get(acc)
      if (!blocks) continue
      const personTaken = taken.filter((a) => a.accountId === acc)
      const gaps = calcFreeGaps(blocks, task.durationMin, deadlineMs, task.window, personTaken)
      const bg = bestGapFor(gaps)
      if (bg) personGaps.push({ accountId: acc, gap: bg })
    }

    const prev = prevMap.get(task.occurrenceId)
    if (prev && eligible.includes(prev.accountId)) {
      const prevStart = Date.parse(prev.start)
      const blocks = availMap.get(prev.accountId)
      if (blocks && prevStart + task.durationMin * 60000 <= deadlineMs) {
        const personTaken = taken.filter((t) => t.accountId === prev.accountId)
        const valid = calcFreeGaps(blocks, task.durationMin, deadlineMs, undefined, personTaken)
        const fits = valid.some(
          (g) =>
            g.startMs <= prevStart &&
            prevStart + task.durationMin * 60000 <= g.endMs,
        )
        if (fits) {
          const end = new Date(prevStart + task.durationMin * 60000).toISOString()
          proposals.push({
            occurrenceId: task.occurrenceId,
            accountId: prev.accountId,
            start: new Date(Date.parse(prev.start)).toISOString(),
            end,
            reason: 'Se mantiene el plan anterior',
            revision: task.version,
          })
          taken.push({ accountId: prev.accountId, startMs: prevStart, durationMin: task.durationMin })
          assignedMin.set(prev.accountId, (assignedMin.get(prev.accountId) ?? 0) + task.durationMin)
          continue
        }
      }
    }

    if (personGaps.length === 0) {
      const reason =
        eligible.length === 1
          ? `${name} no tiene un hueco de ${task.durationMin} min antes del plazo`
          : `Nadie tiene un hueco de ${task.durationMin} min antes del plazo`
      unassigned.push({ occurrenceId: task.occurrenceId, reason })
      continue
    }

    personGaps.sort((a, b) => {
      const ma = assignedMin.get(a.accountId) ?? 0
      const mb = assignedMin.get(b.accountId) ?? 0
      if (ma !== mb) return ma - mb
      if (a.gap.startMs !== b.gap.startMs) return a.gap.startMs - b.gap.startMs
      return eligible.indexOf(a.accountId) - eligible.indexOf(b.accountId)
    })

    const chosen = personGaps[0]
    const cStart = chosen.gap.startMs
    const cEnd = cStart + task.durationMin * 60000
    const cName = names[chosen.accountId] ?? 'otra persona'

    let reason: string
    if (task.fixedAccountId) {
      reason = `Turno fijo de ${cName}`
    } else if (task.window && chosen.gap.inWindow) {
      reason = `${cName} tiene hueco en la franja preferida`
    } else {
      reason = `${cName} es quien menos minutos lleva esta semana`
    }

    proposals.push({
      occurrenceId: task.occurrenceId,
      accountId: chosen.accountId,
      start: new Date(cStart).toISOString(),
      end: new Date(cEnd).toISOString(),
      reason,
      revision: task.version,
    })

    taken.push({ accountId: chosen.accountId, startMs: cStart, durationMin: task.durationMin })
    assignedMin.set(chosen.accountId, (assignedMin.get(chosen.accountId) ?? 0) + task.durationMin)
  }

  return { proposals, unassigned }
}
