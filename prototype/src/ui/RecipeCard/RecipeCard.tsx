import type { CSSProperties } from 'react'
import { Icon } from '../Icon/Icon'
import { RecipeArt } from '../RecipeArt/RecipeArt'
import './RecipeCard.css'

export function RecipeCard({
  recipe,
  photoUrl,
  warning,
  onOpen,
  onAdd,
  addLabel = 'Añadir',
}: {
  recipe: { id: string; name: string; minutes: number; servings: number; ingredients: { name: string }[]; color?: string }
  photoUrl?: string
  warning?: string
  onOpen: () => void
  onAdd?: () => void
  addLabel?: string
}) {
  return (
    <article className="rcard" style={recipe.color ? ({ '--rc': `var(--rc-${recipe.color})` } as CSSProperties) : undefined}>
      <button type="button" className="rcard-main" onClick={onOpen}>
        <span className="rcard-t">{recipe.name}</span>
        <span className="rcard-meta">
          <span><span aria-hidden="true">⏱ </span>{recipe.minutes} min</span>
          <span aria-hidden="true"> · </span>
          <span>{recipe.servings} raciones</span>
        </span>
        {warning && <span className="rcard-warn">{warning}</span>}
      </button>
      <div className="rcard-media">
        {photoUrl
          ? <img src={photoUrl} alt="" className="rcard-img" />
          : <RecipeArt recipe={recipe} size="sm" />
        }
        {onAdd && (
          <button type="button" className="rcard-add" onClick={onAdd} aria-label={`${addLabel} ${recipe.name}`}>
            <Icon name="plus" className="tiny" />{addLabel}
          </button>
        )}
      </div>
    </article>
  )
}
