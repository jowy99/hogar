import { Icon } from '../Icon/Icon'
import './MealCard.css'

export function MealCard({ title, meta, photoUrl, pending, onClick }: { title: string; meta: string; photoUrl?: string; pending?: boolean; onClick?: () => void }) {
  return (
    <button type="button" tabIndex={0} className="group meal4" onClick={onClick}>
      <div className="photo">{photoUrl && <img src={photoUrl} alt="" />}</div>
      <div className="mbody">
        <span className="mt">{title}</span>
        <span className="sub">{meta}{pending && <span role="img" aria-label=", foto pendiente de enviar"><Icon name="cloud" className="tiny" /></span>}</span>
      </div>
    </button>
  )
}
