import { Avatar, ListRow } from '../ui'
import { markTurn, ME, turnDone, type AppState, type RoutineTurn } from '../state/store'
import { dueLabel } from '../state/dates'

/** Turno de una rutina entre las tareas: se marca hecho igual que una tarea; pulsarlo abre su edición (adultos). */
export function TurnRow({ turn, s, showDate, hideWho, onEdit, onYield, note }: { turn: RoutineTurn; s: AppState; showDate?: boolean; hideWho?: boolean; onEdit?: (t: RoutineTurn) => void; onYield?: () => void; note?: string }) {
  const { occurrence: o } = turn
  const who = s.members.find((m) => m.id === o.assignee)
  const done = turnDone(s, turn)
  // Un menor marca su turno, pero deshacerlo borra una tarea y eso queda para los adultos.
  const mine = s.members.find((m) => m.id === ME)?.role !== 'menor' || (o.assignee === ME && !done)
  const meta = [showDate && dueLabel(o.date, done), o.time, `${o.durationMin} min`, 'Rutina', !who && 'quien pueda', note].filter(Boolean).join(' · ')
  return (
    <ListRow
      title={o.title}
      subtitle={meta}
      checked={done}
      onCheck={mine ? () => void markTurn(s, turn) : undefined}
      trailing={who && !hideWho && <Avatar initial={who.initial} name={who.name} />}
      onClick={onEdit ? () => onEdit(turn) : undefined}
      swipeActions={[...(mine ? [{ label: done ? 'Reabrir' : 'Hecho', tone: 'ok' as const, onSelect: () => void markTurn(s, turn) }] : []), ...(onYield ? [{ label: 'Ceder', tone: 'ok' as const, onSelect: onYield }] : [])]}
      menuItems={onEdit || onYield ? [...(onEdit ? [{ label: 'Editar turno', icon: 'pencil' as const, onSelect: () => onEdit(turn) }] : []), ...(onYield ? [{ label: 'Ceder turno', icon: 'arrow' as const, onSelect: onYield }] : [])] : undefined}
    />
  )
}
