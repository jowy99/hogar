import { useStore } from '../state/store'
import { GroupedSection, LargeTitleHeader, ListRow } from '../ui/components'
import { dayLabel, TODAY, WEEK } from '../state/dates'
import { Icon } from '../ui/Icon'

export function MenuScreen({ onOpenRecipe }: { onOpenRecipe: (id: string) => void }) {
  const s = useStore()

  return (
    <>
      <LargeTitleHeader title="Menú" eyebrow="9 – 15 de noviembre" />
      {WEEK.map((d) => {
        const meals = s.meals.filter((m) => m.date === d)
        const isToday = d === TODAY
        return (
          <GroupedSection key={d} header={`${isToday ? 'Hoy, ' : ''}${dayLabel(d)}`} today={isToday}>
            {meals.length === 0 ? (
              <ListRow title="Sin menú" subtitle="Sin planificar" />
            ) : (
              meals.map((m) => {
                const recipe = m.recipeId ? s.recipes.find((r) => r.id === m.recipeId) : undefined
                const label = m.slot === 'comida' ? 'Comida' : 'Cena'
                return (
                  <ListRow
                    key={m.id}
                    title={`${label} · ${m.title}`}
                    subtitle={recipe ? `${m.servings} raciones` : `${m.servings} raciones`}
                    link={!!m.recipeId}
                    leading={<span className="kic"><Icon name="fork" /></span>}
                    onClick={m.recipeId && recipe ? () => onOpenRecipe(recipe.id) : undefined}
                  />
                )
              })
            )}
          </GroupedSection>
        )
      })}
    </>
  )
}
