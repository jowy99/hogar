import { useEffect, useMemo, useState } from 'react'
import { proposeWeek } from '../core/autoMenu'
import { addMeal, useStore } from '../state/store'
import { TODAY, dayLabel } from '../state/dates'
import { useWeek } from '../state/week'
import { Sheet, GroupedSection, Chip, ChipBar, ListRow } from '../ui'
import { Plate } from '../ui/RecipeArt/RecipeArt'
import './TemplateSheet.css'

type Proposal = ReturnType<typeof proposeWeek>['proposals'][number]

export function AutoMenuSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useStore()

  const week = useWeek()

  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [allowRepeat, setAllowRepeat] = useState(false)

  const result = useMemo(() => {
    if (!open) return { proposals: [] as Proposal[], gaps: [] as { date: string; slot: 'comida' | 'cena'; reason: string }[] }
    return proposeWeek({
      weekDates: week.dates.filter((d) => d >= TODAY),
      slots: ['comida', 'cena'],
      meals: s.meals,
      recipes: s.recipes,
      profiles: s.profiles,
      diners: s.members.map((m) => m.id),
      servings: s.members.length,
      allowRepeat: allowRepeat ? s.recipes.map((r) => r.id) : undefined,
    })
  }, [open, s, allowRepeat])

  const byDate = useMemo<Map<string, Proposal[]>>(() => {
    const map = new Map<string, Proposal[]>()
    for (const p of result.proposals) {
      const list = map.get(p.date) ?? []
      list.push(p)
      map.set(p.date, list)
    }
    return new Map([...map.entries()].sort(([a], [b]) => a.localeCompare(b)))
  }, [result.proposals])

  useEffect(() => {
    if (!open) return
    const keys = new Set<string>()
    for (const p of result.proposals) keys.add(`${p.date}|${p.slot}`)
    setSelected(keys)
    setError(false)
  }, [result, open])

  useEffect(() => { if (open) setAllowRepeat(false) }, [open])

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
    if (busy) return
    const toAdd = result.proposals.filter((p) => selected.has(`${p.date}|${p.slot}`))
    const n = toAdd.length
    if (n === 0) { onClose(); return }
    setBusy(true)
    try {
      for (const p of toAdd) {
        await addMeal({ date: p.date, slot: p.slot, recipeId: p.recipeId, title: p.title, servings: p.servings })
      }
      onClose()
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  const n = result.proposals.filter((p) => selected.has(`${p.date}|${p.slot}`)).length
  const hasProposals = result.proposals.length > 0
  const hasGaps = result.gaps.length > 0

  return (
    <Sheet open={open} title="Proponer semana" onCancel={cancelar} onConfirm={aplicar} confirmLabel={busy ? 'Añadiendo…' : n > 0 ? `Añadir ${n}` : 'Cerrar'}>
      <p className="hint">Sale de tu recetario, en este dispositivo y sin gastar cupo: evita alérgenos de la casa y no repite platos. No cambia las comidas que ya tienes.</p>
      <ChipBar label="Opciones"><Chip label="Permitir repetir platos" selected={allowRepeat} onToggle={() => setAllowRepeat((v) => !v)} /></ChipBar>
      {hasProposals && (
        <>
          {Array.from(byDate.entries()).map(([date, proposals]) => (
            <GroupedSection key={date} header={dayLabel(date)}>
              {proposals.map((p) => {
                const key = `${p.date}|${p.slot}`
                const checked = selected.has(key)
                return (
                  <div key={key} className="am-row">
                    <div className="am-day">{dayLabel(p.date)}</div>
                    <Plate kind="otro" className="am-plate rart-sm" />
                    <div className="am-info">
                      <div className="am-title">{p.title}</div>
                      <div className="am-reason">{p.reason}</div>
                    </div>
                    <div className="am-actions">
                      <button
                        type="button"
                        className="am-btn"
                        onClick={() => toggle(key)}
                        aria-label={checked ? `Omitir ${p.title}` : `Cambiar ${p.title}`}
                      >
                        {checked ? 'Omitir' : 'Cambiar'}
                      </button>
                      <button
                        type="button"
                        className="am-btn"
                        onClick={() => toggle(key)}
                        aria-label={checked ? `Quitar ${p.title}` : `Añadir ${p.title}`}
                      >
                        {checked ? 'Quitar' : 'Añadir'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </GroupedSection>
          ))}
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
              />
            )
          })}
        </GroupedSection>
      )}
      {hasGaps && !allowRepeat && (
        <p className="hint">Añade más recetas o permite repetir platos para completar la semana.</p>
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
