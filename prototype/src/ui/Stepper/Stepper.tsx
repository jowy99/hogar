import { Icon } from '../Icon/Icon'
import './Stepper.css'

export function Stepper({ value, min = 1, max = 99, step = 1, onChange, label, unit }: { value: number; min?: number; max?: number; step?: number; onChange: (v: number) => void; label: string; unit?: string }) {
  return (
    <div className="stp" role="group" aria-label={label}>
      <button tabIndex={0} type="button" aria-label={`Menos ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}>
        <Icon name="minus" />
      </button>
      <span className="stp-v" aria-live="polite">{value}{unit ? ` ${unit}` : ''}</span>
      <button tabIndex={0} type="button" aria-label={`Más ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}>
        <Icon name="plus" />
      </button>
    </div>
  )
}
