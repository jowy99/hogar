import { useState } from 'react'
import { deleteMeal, useStore } from '../state/store'
import { pendingFor } from '../core/suggestions'
import { GroupedSection, Icon, LargeTitleHeader, ListRow } from '../ui'
import { dayLabel, TODAY, WEEK } from '../state/dates'
import type { Meal } from '../core/model'
import { MealSheet, type MealTarget } from './MealSheet'
import { SuggestionSheet } from './SuggestionSheet'

const SLOTS: { slot: Meal['slot']; label: string }[] = [{ slot: 'comida', label: 'Comida' }, { slot: 'cena', label: 'Cena' }]

export function MenuScreen({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const s = useStore()
  const [sheet, setSheet] = useState<{ meal?: Meal; target?: MealTarget } | null>(null)
  const [suggesting, setSuggesting] = useState<Meal | null>(null)

  return (
    <>
      <LargeTitleHeader title="Menú" eyebrow="9 – 15 de noviembre" />
      {WEEK.map((d) => {
        const isToday = d === TODAY
        return (
          <GroupedSection key={d} header={`${isToday ? 'Hoy, ' : ''}${dayLabel(d)}`} today={isToday}>
            {SLOTS.map(({ slot, label }) => {
              const meal = s.meals.find((m) => m.date === d && m.slot === slot)
              if (!meal) {
                return (
                  <ListRow
                    key={slot}
                    title={label}
                    subtitle={<span className="accent-text">Añadir</span>}
                    leading={<span className="kic"><Icon name="plus" /></span>}
                    onClick={() => setSheet({ target: { date: d, slot } })}
                  />
                )
              }
              const recipe = meal.recipeId ? s.recipes.find((r) => r.id === meal.recipeId) : undefined
              const edit = () => setSheet({ meal })
              const sugCount = pendingFor(meal.id, s.suggestions).length
              return (
                <ListRow
                  key={meal.id}
                  title={`${label} · ${meal.title}`}
                  subtitle={`${meal.servings} ${meal.servings === 1 ? 'ración' : 'raciones'}${recipe ? '' : ' · Sin receta'}${sugCount > 0 ? ` · ${sugCount} ${sugCount === 1 ? 'sugerencia' : 'sugerencias'}` : ''}`}
                  link={!!recipe}
                  leading={<span className="kic"><Icon name="fork" /></span>}
                  onClick={recipe ? () => onOpenRecipe(recipe.id) : edit}
                  swipeActions={[
                    { label: 'Sugerir', tone: 'ok', onSelect: () => setSuggesting(meal) },
                    { label: 'Mover', tone: 'ok', onSelect: edit },
                    { label: 'Quitar', tone: 'del', onSelect: () => void deleteMeal(meal) },
                  ]}
                  menuItems={[
                    { label: 'Sugerencias', icon: 'person', onSelect: () => setSuggesting(meal) },
                    { label: 'Cambiar o mover', icon: 'pencil', onSelect: edit },
                    { label: 'Quitar del menú', icon: 'trash', danger: true, onSelect: () => void deleteMeal(meal) },
                  ]}
                />
              )
            })}
          </GroupedSection>
        )
      })}
      <p className="hint">Mantén pulsada una comida, o usa Mayús+F10, para cambiarla o moverla de día.</p>
      <MealSheet open={!!sheet} meal={sheet?.meal} target={sheet?.target} onClose={() => setSheet(null)} />
      <SuggestionSheet open={!!suggesting} meal={suggesting ?? undefined} onClose={() => setSuggesting(null)} />
    </>
  )
}
