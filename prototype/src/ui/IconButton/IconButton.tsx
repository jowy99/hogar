import { Icon, type IconName } from '../Icon/Icon'
import { cx } from '../cx'
import './IconButton.css'

export function IconButton({ icon, label, onClick, accent }: { icon: IconName; label: string; onClick: () => void; accent?: boolean }) {
  return (
    <button type="button" tabIndex={0} className={cx('glass icon-btn', accent && 'accent')} aria-label={label} onClick={onClick}>
      <Icon name={icon} />
    </button>
  )
}
