import { useEffect, useMemo, useState } from 'react'
import { proposeWeek } from '../core/autoMenu'
import { addMeal, useStore } from '../state/store'
import { TODAY, WEEK, dayLabel } from '../state/dates'
import { Sheet, GroupedSection, ListRow } from '../ui'

export function AutoMenuSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useStore()

  const result = useMemo(() => {
    if (!open) return { proposals: [] as { date: string; slot: 'comida' | 'cena'; recipeId: string; title: string; servings: number; reason: string }[], gaps: [] as { date: string; slot: 'comida' | 'cena'; reason: string }[] }
    return proposeWeek({
      weekDates: WEEK.filter((d) => d >= TODAY),
      slots: ['comida', 'cena'],
      meals: s.meals,
      recipes: s.recipes,
      profiles: s.profiles,
      diners: s.members.map((m) => m.id),
      servings: s.members.length,
    })
  }, [open, s])

  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!open) return
    const keys = new Set<string>()
    for (const p of result.proposals) keys.add(`${p.date}|${p.slot}`)
    for (const g of result.gaps) keys.add(`${g.date}|${g.slot}`)
    setSelected(keys)
    setError(false)
  }, [result, open])

  const cancelar = () => {
    if (busy) return
    onClose()
  }

  const toggle = (key: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  const aplicar = async () => {
    const n = selected.size
    if (n === 0) { onClose(); return }
    setBusy(true)
    try {
      for (const p of result.proposals) {
        const key = `${p.date}|${p.slot}`
        if (selected.has(key)) {
          await addMeal({ date: p.date, slot: p.slot, recipeId: p.recipeId, title: p.title, servings: p.servings })
        }
      }
      onClose()
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  const n = selected.size
  const hasProposals = result.proposals.length > 0
  const hasGaps = result.gaps.length > 0

  return (
    <Sheet open={open} title="Proponer semana" onCancel={cancelar} onConfirm={aplicar} confirmLabel={busy ? 'Añadiendo…' : n > 0 ? `Añadir ${n}` : 'Cerrar'}>
      <p className="hint">Sale de tu recetario, en este dispositivo y sin gastar cupo: evita alérgenos de la casa y no repite platos. No cambia las comidas que ya tienes.</p>
      {hasProposals && (
        <>
          {(() => {
            const byDate = new Map<string, typeof result.proposals>()
            for (const p of result.proposals) {
              const list = byDate.get(p.date) ?? []
              byDate.set(p.date, list)
              list.push(p)
            }
            return Array.from(byDate.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([date, proposals]) => (
              <GroupedSection key={date} header={dayLabel(date)}>
                {proposals.map((p) => {
                  const key = `${p.date}|${p.slot}`
                  return (
                    <ListRow
                      key={key}
                      title={`${p.slot === 'comida' ? 'Comida' : 'Cena'} · ${p.title}`}
                      subtitle={p.reason}
                      checked={selected.has(key)}
                      onCheck={() => toggle(key)}
                    />
                  )
                })}
              </GroupedSection>
            ))
          })()}
        </>
      )}
      {hasGaps && (
        <GroupedSection header="Sin propuesta">
          {result.gaps.map((g) => {
            const key = `${g.date}|${g.slot}`
            return (
              <ListRow
                key={key}
                title={`${dayLabel(g.date)} · ${g.slot === 'comida' ? 'Comida' : 'Cena'}`}
                subtitle={g.reason}
                checked={selected.has(key)}
                onCheck={() => toggle(key)}
              />
            )
          })}
        </GroupedSection>
      )}
      {!hasProposals && !hasGaps && (
        <p className="hint">La semana ya está completa.</p>
      )}
      {error && (
        <p className="hint form-error" role="alert">No se ha podido añadir. Inténtalo de nuevo.</p>
      )}
    </Sheet>
  )
}
