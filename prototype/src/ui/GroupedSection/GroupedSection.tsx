import { type CSSProperties, type ReactNode, useRef } from 'react'
import { useFlip } from '../motion/useFlip'
import { cx } from '../cx'
import { Icon, type IconName } from '../Icon/Icon'
import './GroupedSection.css'

/** Áreas con marca de color propia (tokens --c-*). */
export type Area = 'hoy' | 'tareas' | 'menu' | 'compra' | 'agenda' | 'recetas' | 'ajustes'

export const areaStyle = (area?: Area): CSSProperties | undefined =>
  area ? ({ '--c': `var(--c-${area})`, '--tile': `var(--t-${area})` } as CSSProperties) : undefined

export function GroupedSection({ header, today, area, drop, accept, children }: { header?: string; today?: boolean; area?: Area; drop?: string; accept?: string; children: ReactNode }) {
  const group = useRef<HTMLDivElement>(null)
  useFlip(group)
  return (
    <section className="gsec" data-area={area} data-drop={drop} data-accept={accept} style={areaStyle(area)}>
      {header && <h3 className={cx('ghead', today && 'today')}>{header}</h3>}
      <div ref={group} className="group">{children}</div>
    </section>
  )
}

/** Vacío: qué pasa y, si lo hay, el siguiente paso. */
export function EmptyState({ text, hint, icon, action }: { text: string; hint?: string; icon?: IconName; action?: ReactNode }) {
  return <div className="empty">{icon && <span className="empty-ic" aria-hidden="true"><Icon name={icon} /></span>}<p><b>{text}</b>{hint && <small>{hint}</small>}</p>{action}</div>
}
