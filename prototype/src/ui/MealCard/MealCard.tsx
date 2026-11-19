import { Icon } from '../Icon/Icon'
import { RecipeArt } from '../RecipeArt/RecipeArt'
import './MealCard.css'

export function MealCard({ title, meta, photoUrl, art, pending, onClick }: { title: string; meta: string; photoUrl?: string; art?: { name: string; ingredients: { name: string }[] }; pending?: boolean; onClick?: () => void }) {
  return (
    <button type="button" tabIndex={0} className={photoUrl ? 'group meal4 has-photo' : 'group meal4'} onClick={onClick}>
      <div className="photo">
        {photoUrl ? <img src={photoUrl} alt="" /> : <RecipeArt recipe={art ?? { name: title, ingredients: [] }} size="lg" />}
      </div>
      <div className="mbody">
        <span className="mt">{title}</span>
        <span className="sub">{meta}{pending && <span role="img" aria-label=", foto pendiente de enviar"><Icon name="cloud" className="tiny" /></span>}</span>
      </div>
    </button>
  )
}
