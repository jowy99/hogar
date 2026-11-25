import { useState } from 'react'
import { deleteMeal, updateMeal, useStore } from '../state/store'
import { moveMeal } from '../core/mealMove'
import { pendingFor } from '../core/suggestions'
import { GroupedSection, Icon, LargeTitleHeader, ListRow, Banner, HeaderButton, WeekNav, SegmentedControl } from '../ui'
import { checkWeek } from '../core/menuCheck'
import { dayLabel, TODAY } from '../state/dates'
import { useWeek } from '../state/week'
import type { Meal } from '../core/model'
import type { MenuIssue } from '../core/menuCheck'
import { KIND_LABEL, mealAttendees, mealKind } from '../core/mealParts'
import { dishKind } from '../core/dishKind'
import { MealSheet, type MealTarget } from './MealSheet'
import { SuggestionSheet } from './SuggestionSheet'
import { AutoMenuSheet } from './AutoMenuSheet'
import { TemplateSheet } from './TemplateSheet'
import { WeekGrid } from './WeekGrid'
import './MenuScreen.css'

const SLOTS: { slot: Meal['slot']; label: string }[] = [{ slot: 'comida', label: 'Comida' }, { slot: 'cena', label: 'Cena' }]

function joinPeople(names: string[]): string {
  const sorted = [...names].sort()
  if (sorted.length === 1) return sorted[0]
  if (sorted.length === 2) return `${sorted[0]} y ${sorted[1]}`
  return [...sorted.slice(0, -1).join(', '), ' y ', sorted[sorted.length - 1]].join('')
}

interface GroupedIssue {
  kind: MenuIssue['kind']
  text: string
}

function groupIssues(list: MenuIssue[], members: { id: string; name: string }[]): GroupedIssue[] {
  const memberName = new Map<string, string>()
  for (const m of members) memberName.set(m.id, m.name)

  const groups = new Map<string, { people: Set<string>; restriction?: string }>()
  const repeats: GroupedIssue[] = []

  for (const i of list) {
    if (i.kind === 'repeat') {
      // El título ya está en la tarjeta: basta con decir qué otro día se come.
      const day = i.message?.match(/ya está el (.+)$/)?.[1]
      repeats.push({ kind: 'repeat', text: day ? `También el ${day}` : i.message ?? '' })
      continue
    }

    let key: string
    let restriction: string | undefined
    if (i.kind === 'allergen' && i.finding) {
      key = `allergen|${i.finding.ingredient.toLowerCase()}|${i.finding.restriction.toLowerCase()}`
      restriction = i.finding.restriction.toLowerCase()
    } else if (i.kind === 'review' && i.finding) {
      key = `review|${i.finding.ingredient.toLowerCase()}`
    } else {
      continue
    }

    const entry = groups.get(key) ?? { people: new Set<string>(), restriction }
    if (i.accountId) entry.people.add(i.accountId)
    groups.set(key, entry)
  }

  if (groups.size === 0 && repeats.length === 0) return []

  const result: GroupedIssue[] = []

  for (const [, { people, restriction }] of groups) {
    const personas = joinPeople([...people].map((id) => memberName.get(id) ?? id))
    const sorted = [...people].sort()
    const first = list.find((i) => i.accountId === sorted[0])
    if (!first || !first.finding) continue

    if (first.kind === 'allergen') {
      result.push({
        kind: 'allergen',
        text: `Contiene ${first.finding.ingredient.toLowerCase()} · ${personas} (${restriction})`,
      })
    } else if (first.kind === 'review') {
      result.push({
        kind: 'review',
        text: `Revisar ${first.finding.ingredient.toLowerCase()} · ${personas}`,
      })
    }
  }

  result.push(...repeats)
  return result
}

function summaryOf(meal: Meal, s: ReturnType<typeof useStore>): string {
  const kind = mealKind(meal)
  const attendees = mealAttendees(meal, s.members.map((m) => m.id))
  const totalMembers = s.members.length
  const hasAttendees = attendees.length < totalMembers
  const sugCount = pendingFor(meal.id, s.suggestions).length
  const parts: string[] = []
  if (kind !== 'cocinar') {
    parts.push(KIND_LABEL[kind])
  } else {
    parts.push(`${meal.servings} ${meal.servings === 1 ? 'ración' : 'raciones'}`)
  }
  if (kind === 'cocinar' && !meal.recipeId) parts.push('Sin receta')
  if (meal.dessertRecipeId) parts.push('con postre')
  if (hasAttendees) parts.push(`${attendees.length} de ${totalMembers} comen`)
  if (sugCount > 0) parts.push(`${sugCount} ${sugCount === 1 ? 'sugerencia' : 'sugerencias'}`)
  return parts.join(' · ')
}

export function MenuScreen({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const s = useStore()
  const week = useWeek()
  const colorOf = (m: Meal) => { const c = s.recipes.find((r) => r.id === m.recipeId)?.color; return c ? `var(--rc-${c})` : undefined }
  const issues = checkWeek({ meals: s.meals.filter((m) => mealKind(m) === 'cocinar' && week.dates.includes(m.date)), recipes: s.recipes, profiles: s.profiles, diners: (meal) => mealAttendees(meal, s.members.map((m) => m.id)) })
  const byMeal = new Map<string, MenuIssue[]>()
  for (const i of issues) {
    const list = byMeal.get(i.mealId) ?? []
    byMeal.set(i.mealId, list)
    list.push(i)
  }

  // Las repeticiones se ven en cada comida, pero no son avisos: el banner solo cuenta lo que hay que comprobar.
  const toCheck = [...byMeal.values()].filter((list) => list.some((i) => i.kind !== 'repeat'))
  const withAllergen = toCheck.filter((list) => list.some((i) => i.kind === 'allergen')).length

  const [sheet, setSheet] = useState<{ meal?: Meal; target?: MealTarget } | null>(null)
  const [suggesting, setSuggesting] = useState<Meal | null>(null)
  const [proposing, setProposing] = useState(false)
  const [templatesOpen, setTemplatesOpen] = useState(false)

  return (
    <>
      <LargeTitleHeader title="Menú" actions={
        <>
          <HeaderButton label="Plantillas" onClick={() => setTemplatesOpen(true)} />
          <HeaderButton label="Proponer" hidden={{ after: 'semana' }} onClick={() => setProposing(true)} strong />
        </>
      } />
      <div className="mr-switch"><SegmentedControl label="Menú o recetas" value="menu" onChange={(v) => { if (v === 'recetas') location.hash = 'recetas' }} options={[{ value: 'menu', label: 'Semana' }, { value: 'recetas', label: 'Recetas' }]} /></div>
      <WeekNav />
      {toCheck.length > 0 && (
        <Banner tone={withAllergen > 0 ? 'warn' : 'info'}>
          {withAllergen > 0
            ? `${withAllergen} ${withAllergen === 1 ? 'comida lleva' : 'comidas llevan'} algo que alguien de casa no puede comer. Están marcadas con ⚠.`
            : `${toCheck.length} ${toCheck.length === 1 ? 'comida tiene' : 'comidas tienen'} un ingrediente que conviene comprobar por las alergias de casa.`}
        </Banner>
      )}
      <div className="menu-list">
        {week.dates.map((d) => {
          const isToday = d === TODAY
          const memberIds = s.members.map((m) => m.id)
          return (
            <GroupedSection key={d} header={isToday ? `Hoy, ${dayLabel(d).toLocaleLowerCase('es-ES')}` : dayLabel(d)} today={isToday} area="menu">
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
              const kind = mealKind(meal)
              const attendees = mealAttendees(meal, memberIds)
              const totalMembers = memberIds.length
              const hasAttendees = attendees.length < totalMembers
              const sugCount = pendingFor(meal.id, s.suggestions).length
              const mealIssues = byMeal.get(meal.id) ?? []
              const grouped = groupIssues(mealIssues, s.members)
              const parts: string[] = []
              if (kind !== 'cocinar') {
                parts.push(KIND_LABEL[kind])
              } else {
                parts.push(`${meal.servings} ${meal.servings === 1 ? 'ración' : 'raciones'}`)
              }
              if (kind === 'cocinar' && !meal.recipeId) parts.push('Sin receta')
              if (meal.dessertRecipeId) parts.push('con postre')
              if (hasAttendees) parts.push(`${attendees.length} de ${totalMembers} comen`)
              if (sugCount > 0) parts.push(`${sugCount} ${sugCount === 1 ? 'sugerencia' : 'sugerencias'}`)
              const textoActual = parts.join(' · ')
              return (
                <ListRow
                  key={meal.id}
                  title={`${label} · ${meal.title}`}
                  subtitle={
                    <>
                      {textoActual}
                      {grouped.map((g, k) => (
                        <span key={k} className={`issue issue-${g.kind}`}>{g.text}</span>
                      ))}
                    </>
                  }
                  link={!!recipe}
                  leading={<span className="rc-bar" style={{ background: colorOf(meal) ?? 'var(--line)' }} aria-hidden="true" />}
                  onClick={recipe ? () => onOpenRecipe(`${recipe.id}@${meal.date}`) : edit}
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
      </div>
      <WeekGrid
        meals={s.meals}
        summary={(meal) => summaryOf(meal, s)}
        issuesFor={(meal) => groupIssues(byMeal.get(meal.id) ?? [], s.members)}
        onOpen={(meal) => { const r = meal.recipeId ? s.recipes.find((x) => x.id === meal.recipeId) : undefined; if (r) onOpenRecipe(`${r.id}@${meal.date}`); else setSheet({ meal }) }}
        onAdd={(date, slot) => setSheet({ target: { date, slot } })}
        onMove={(id, date, slot) => { for (const c of moveMeal(s.meals, id, date, slot)) void updateMeal(c.meal, c.patch) }}
        colorOf={colorOf}
        dishOf={(meal) => dishKind(s.recipes.find((r) => r.id === meal.recipeId) ?? { name: meal.title, ingredients: [] })}
      />
      <MealSheet open={!!sheet} meal={sheet?.meal} target={sheet?.target} onClose={() => setSheet(null)} />
      <SuggestionSheet open={!!suggesting} meal={suggesting ?? undefined} onClose={() => setSuggesting(null)} />
      <AutoMenuSheet open={proposing} onClose={() => setProposing(false)} />
      <TemplateSheet open={templatesOpen} onClose={() => setTemplatesOpen(false)} />
    </>
  )
}
