import { type ReactNode } from 'react'
import { cx } from '../cx'
import './GroupedSection.css'

export function GroupedSection({ header, today, children }: { header?: string; today?: boolean; children: ReactNode }) {
  return (
    <section>
      {header && <h3 className={cx('ghead', today && 'today')}>{header}</h3>}
      <div className="group">{children}</div>
    </section>
  )
}

export function EmptyState({ text, action }: { text: string; action?: ReactNode }) {
  return <div className="empty"><p>{text}</p>{action}</div>
}
