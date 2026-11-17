import { useMemo, useState } from 'react'
import { useStore } from '../state/store'
import { cleaningPlan, applyCleaningPlan, type PlanItem } from '../state/cleaningPlan'
import { dayLabel } from '../state/dates'
import { Sheet, GroupedSection, ListRow } from '../ui'

export function PlannerSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useStore()
  const plan = useMemo(() => (open ? cleaningPlan(s) : null), [open, s])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const aplicar = async () => {
    if (!plan || plan.items.length === 0 || busy) return
    setBusy(true)
    setError(null)
    try {
      await applyCleaningPlan(s, plan.items)
      onClose()
    } catch (e) {
      setError('No se ha podido aplicar el plan. Inténtalo de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  const allKept = plan !== null && plan.items.length > 0 && plan.items.every(i => i.kept)

  const handleConfirm = () => {
    if (!plan || allKept || plan.items.length === 0) {
      onClose()
    } else {
      void aplicar()
    }
  }

  const grouped = useMemo(() => {
    const map = new Map<string, PlanItem[]>()
    for (const item of plan?.items ?? []) {
      const list = map.get(item.date) ?? []
      list.push(item)
      map.set(item.date, list)
    }
    return map
  }, [plan])

  return (
    <Sheet
      open={open}
      title="Plan de limpieza"
      onCancel={onClose}
      onConfirm={handleConfirm}
      confirmLabel={allKept ? 'Listo' : 'Aplicar'}
    >
      {plan === null ? (
        <p className="hint">Cargando…</p>
      ) : (
        <>
          <p className="hint">Calculado en este dispositivo con los huecos libres de cada persona. Revísalo antes de aplicarlo.</p>

          {error && <p className="hint form-error" role="alert">{error}</p>}

          {plan.items.length === 0 && plan.gaps.length === 0 ? (
            <p className="hint">No hay turnos que planificar esta semana.</p>
          ) : (
            <>
              {[...grouped.entries()].map(([date, dayItems]) => (
                <GroupedSection key={date} header={dayLabel(date)}>
                  {dayItems.map(it => (
                    <ListRow
                      key={it.occurrenceId}
                      title={it.title}
                      subtitle={`${it.time} · ${it.durationMin} min · ${it.reason}`}
                      trailing={<span className="av" aria-label={`Responsable ${it.name}`}>{it.name[0]}</span>}
                    />
                  ))}
                </GroupedSection>
              ))}

              {plan.gaps.length > 0 && (
                <GroupedSection header="No caben">
                  {plan.gaps.map(g => (
                    <ListRow
                      key={g.occurrenceId}
                      title={g.title}
                      subtitle={`${dayLabel(g.date)} · ${g.reason}`}
                    />
                  ))}
                </GroupedSection>
              )}
            </>
          )}
        </>
      )}
    </Sheet>
  )
}
