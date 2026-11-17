import type { ReactNode } from 'react'
import { Icon, type IconName } from '../Icon/Icon'
import './StatTile.css'

export function StatTile({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) {
  return (
    <div className="stat">
      <Icon name={icon} className="stat-ic" />
      <span className="stat-l">{label}</span>
      <span className="stat-v">{children}</span>
    </div>
  )
}

export function StatRow({ children }: { children: ReactNode }) {
  return <div className="statrow">{children}</div>
}
