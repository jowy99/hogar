import { fairShare } from '../core/fairShare'
import { useStore, routineTurns, turnDone } from '../state/store'
import { useWeek } from '../state/week'
import { WeekNav } from '../ui'
import './FairSharePanel.css'

function formatMin(m: number): string {
  return m < 60
    ? `${m} min`
    : `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ''}`.trim()
}

export function FairSharePanel() {
  const s = useStore()
  const week = useWeek()
  // Un turno hecho ya cuenta como su tarea terminada.
  const turns = routineTurns(s, week.dates[0], week.dates[6]).filter((t) => !turnDone(s, t)).map((t) => ({
    assignee: t.occurrence.assignee,
    date: t.occurrence.date,
    durationMin: t.occurrence.durationMin,
  }))
  const r = fairShare({
    members: s.members,
    tasks: s.tasks,
    turns,
    from: week.dates[0],
    to: week.dates[6],
  })

  const max = Math.max(...r.people.map((p) => p.assignedMin), 0)

  if (r.totalMin === 0) {
    return <p className="hint">No hay tareas ni turnos esta semana.</p>
  }

  return (
    <>
      <WeekNav />
      <p className="hint">
        Minutos de tareas y turnos de esta semana. Las tareas sin duración cuentan 15 min.
      </p>
      <ul className="share">
        {r.people.map((p) => (
          <li key={p.accountId}>
            <div className="share-top">
              <span className="share-name">{p.name}</span>
              <span className="share-min">{formatMin(p.assignedMin)}</span>
            </div>
            <div
              className="share-bar"
              role="img"
              aria-label={`${p.name}: ${p.pct} % del total, ${formatMin(p.doneMin)} hechos`}
            >
              <span
                className="share-fill"
                style={{ width: `${max ? (p.assignedMin / max) * 100 : 0}%` }}
              />
              <span
                className="share-done"
                style={{ width: `${max ? (p.doneMin / max) * 100 : 0}%` }}
              />
            </div>
            <div className="share-sub">
              {p.pct} % · {formatMin(p.doneMin)} hechos
            </div>
          </li>
        ))}
      </ul>
      {r.maxGapMin >= 60 ? (
        <p className="hint">
          Hay {formatMin(r.maxGapMin)} de diferencia entre quien más y quien menos lleva. Puedes
          proponer un relevo desde Rutinas.
        </p>
      ) : (
        <p className="hint">El reparto está equilibrado esta semana.</p>
      )}
    </>
  )
}
