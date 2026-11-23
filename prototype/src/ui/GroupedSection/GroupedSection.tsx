import { type CSSProperties, type ReactNode } from 'react'
import { cx } from '../cx'
import './GroupedSection.css'

/** Áreas con marca de color propia (tokens --c-*). */
export type Area = 'hoy' | 'tareas' | 'menu' | 'compra' | 'agenda' | 'recetas' | 'ajustes'

export const areaStyle = (area?: Area): CSSProperties | undefined =>
  area ? ({ '--c': `var(--c-${area})`, '--tile': `var(--t-${area})` } as CSSProperties) : undefined

export function GroupedSection({ header, today, area, drop, accept, children }: { header?: string; today?: boolean; area?: Area; drop?: string; accept?: string; children: ReactNode }) {
  return (
    <section className="gsec" data-area={area} data-drop={drop} data-accept={accept} style={areaStyle(area)}>
      {header && <h3 className={cx('ghead', today && 'today')}>{header}</h3>}
      <div className="group">{children}</div>
    </section>
  )
}

export function EmptyState({ text, action }: { text: string; action?: ReactNode }) {
  return <div className="empty"><p>{text}</p>{action}</div>
}
