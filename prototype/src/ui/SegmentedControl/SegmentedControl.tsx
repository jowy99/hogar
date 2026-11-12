import type { CSSProperties } from 'react'
import './SegmentedControl.css'

export function SegmentedControl<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div
      className="glass segctl"
      role="group"
      aria-label={label}
      style={{ '--n': options.length, '--i': Math.max(0, options.findIndex((o) => o.value === value)) } as CSSProperties}
    >
      <span className="lens" aria-hidden="true" />
      {options.map((o) => (
        <button type="button" tabIndex={0} key={o.value} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  )
}
