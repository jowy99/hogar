import type { ReactNode } from 'react'
import './Chip.css'
import { Icon } from '../Icon/Icon'

export function Chip({ label, selected, onToggle }: { label: string; selected: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className="chip"
      aria-pressed={selected}
      onClick={onToggle}
    >
      {label}
    </button>
  )
}

export function ChipBar({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="chipbar" role="group" aria-label={label}>
      {children}
    </div>
  )
}

export function TokenChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="token">
      {label}
      <button type="button" aria-label={`Quitar ${label}`} onClick={onRemove}>
        <Icon name="close" className="tiny" />
      </button>
    </span>
  )
}

export function AddTokenChip({ label = 'Añadir', onClick }: { label?: string; onClick: () => void }) {
  return (
    <button type="button" className="token-add" onClick={onClick}>
      <Icon name="plus" className="tiny" />
      {label}
    </button>
  )
}
