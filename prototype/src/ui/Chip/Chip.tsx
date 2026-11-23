import type { ReactNode } from 'react'
import './Chip.css'

export function Chip({ label, selected, onToggle }: { label: string; selected: boolean; onToggle: () => void }) {
  return (
    <button tabIndex={0}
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

