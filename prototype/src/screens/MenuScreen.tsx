import { useState } from 'react'
import { deleteMeal, useStore } from '../state/store'
import { pendingFor } from '../core/suggestions'
import { GroupedSection, Icon, LargeTitleHeader, ListRow, Banner, HeaderButton } from '../ui'
import { checkWeek } from '../core/menuCheck'
import { dayLabel, TODAY, WEEK } from '../state/dates'
import type { Meal } from '../core/model'
import type { MenuIssue } from '../core/menuCheck'
import { MealSheet, type MealTarget } from './MealSheet'
import { SuggestionSheet } from './SuggestionSheet'
import { AutoMenuSheet } from './AutoMenuSheet'
import './MenuScreen.css'

const SLOTS: { slot: Meal['slot']; label: string }[] = [{ slot: 'comida', label: 'Comida' }, { slot: 'cena', label: 'Cena' }]

export function MenuScreen({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const s = useStore()
  const issues = checkWeek({ meals: s.meals, recipes: s.recipes, profiles: s.profiles, diners: () => s.members.map((m) => m.id) })
  const byMeal = new Map<string, MenuIssue[]>()
  for (const i of issues) {
    const list = byMeal.get(i.mealId) ?? []
    byMeal.set(i.mealId, list)
    list.push(i)
  }
  const nameOf = (id?: string) => s.members.find((m) => m.id === id)?.name ?? 'alguien'
  const issueText = (i: MenuIssue): string => {
    if (i.kind === 'allergen' && i.finding) return `Contiene ${i.finding.ingredient.toLowerCase()} · ${nameOf(i.accountId)} (${i.finding.restriction.toLowerCase()})`
    if (i.kind === 'review' && i.finding) return `Revisar ${i.finding.ingredient.toLowerCase()} · ${nameOf(i.accountId)}`
    return i.message ?? ''
  }
  const [sheet, setSheet] = useState<{ meal?: Meal; target?: MealTarget } | null>(null)
  const [suggesting, setSuggesting] = useState<Meal | null>(null)
  const [proposing, setProposing] = useState(false)

  return (
    <>
      <LargeTitleHeader title="Menú" eyebrow="9 – 15 de noviembre" actions={<HeaderButton label="Proponer" hidden={{ after: 'semana' }} onClick={() => setProposing(true)} strong />} />
      {issues.length > 0 && (
        <Banner tone={issues.every((i) => i.kind === 'review') ? 'info' : 'warn'}>
          {`${issues.length} ${issues.length === 1 ? 'aviso' : 'avisos'} en el menú de esta semana: revisa las comidas marcadas.`}
        </Banner>
      )}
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
              const mealIssues = byMeal.get(meal.id) ?? []
              const textoActual = `${meal.servings} ${meal.servings === 1 ? 'ración' : 'raciones'}${recipe ? '' : ' · Sin receta'}${sugCount > 0 ? ` · ${sugCount} ${sugCount === 1 ? 'sugerencia' : 'sugerencias'}` : ''}`
              return (
                <ListRow
                  key={meal.id}
                  title={`${label} · ${meal.title}`}
                  subtitle={
                    <>
                      {textoActual}
                      {mealIssues.map((i, k) => <span key={k} className={i.kind === 'allergen' ? 'issue issue-strong' : 'issue'}>{issueText(i)}</span>)}
                    </>
                  }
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
      <AutoMenuSheet open={proposing} onClose={() => setProposing(false)} />
    </>
  )
}
