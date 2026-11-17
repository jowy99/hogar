import { Icon } from '../Icon/Icon'
import './Stepper.css'

export function Stepper({ value, min = 1, max = 99, onChange, label, unit }: { value: number; min?: number; max?: number; onChange: (v: number) => void; label: string; unit?: string }) {
  return (
    <div className="stp" role="group" aria-label={label}>
      <button type="button" aria-label={`Menos ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Icon name="minus" />
      </button>
      <span className="stp-v" aria-live="polite">{value}{unit ? ` ${unit}` : ''}</span>
      <button type="button" aria-label={`Más ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Icon name="plus" />
      </button>
    </div>
  )
}
