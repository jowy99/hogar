import type { ReactElement } from 'react'
import { dishKind, DISH_LABEL, type DishKind } from '../../core/dishKind'
import { cx } from '../cx'
import './RecipeArt.css'

/* Dibujos de trazo en una rejilla de 48: plato visto de lado o desde arriba, un rasgo por tipo. */
const ART: Record<DishKind, ReactElement> = {
  sopa: <><path d="M8 24h32a16 14 0 0 1-32 0z" /><path d="M14 31h20" className="soft" /><path d="M19 17c0-3 3-3 3-6M26 17c0-3 3-3 3-6" /></>,
  ensalada: <><path d="M8 26h32a16 13 0 0 1-32 0z" /><path d="M14 26c1-5 5-8 9-8M22 26c2-6 7-9 12-8M30 26c0-3 2-6 6-6" /></>,
  arroz: <><path d="M8 27h32a16 12 0 0 1-32 0z" /><path d="M12 27c2-8 22-8 24 0" /><path d="M18 22h2M23 20h2M28 22h2M21 25h2M26 25h2" className="dots" /></>,
  pasta: <><path d="M8 26h32a16 13 0 0 1-32 0z" /><path d="M14 26c2-4 4 0 6-4s4 0 6-4 4 0 6-4" /><path d="M30 10l6 10" /></>,
  legumbres: <><path d="M8 25h32a16 14 0 0 1-32 0z" /><circle cx="17" cy="21" r="2.4" /><circle cx="24" cy="19" r="2.4" /><circle cx="31" cy="21" r="2.4" /></>,
  huevo: <><path d="M9 25c-1-7 5-12 12-11 5-4 14-2 16 5 5 3 4 12-2 14-4 5-15 5-19 0-4 0-7-3-7-8z" /><circle cx="23" cy="24" r="5.5" className="fill" /></>,
  carne: <><path d="M33 14a9 9 0 0 0-12 0l-5 5a9 9 0 0 0 13 13l5-5a9 9 0 0 0-1-13z" /><path d="M17 31l-6 6" /><circle cx="9" cy="36" r="2.2" /><circle cx="12" cy="39" r="2.2" /></>,
  pescado: <><path d="M8 24c6-8 18-10 26 0-8 10-20 8-26 0z" /><path d="M34 24l7-6v12z" /><circle cx="15" cy="22" r="1.4" className="fill" /></>,
  verdura: <><path d="M24 40c-8-4-12-12-10-22 6 0 12 4 10 22z" /><path d="M24 40c8-4 12-12 10-22-6 0-12 4-10 22z" /><path d="M24 40V22" /></>,
  postre: <><path d="M12 32h24v6H12z" /><path d="M14 32V24h20v8" /><path d="M14 27c3 2 5-2 7 0s5 2 7 0 4-2 6 0" /><circle cx="24" cy="18" r="2.5" className="fill" /></>,
  otro: <><circle cx="24" cy="25" r="11" /><circle cx="24" cy="25" r="6" className="soft" /><path d="M5 11v7a2.5 2.5 0 0 0 5 0v-7M7.5 18v20M42 11v27M42 11c-3 2-4 6-4 10h4" /></>,
}

/** Ilustración de una receta sin foto, según su tipo de plato (docs/PATRONES-UI.md). */
export function RecipeArt({ recipe, size = 'sm', className }: { recipe: { name: string; ingredients: { name: string }[] }; size?: 'sm' | 'lg'; className?: string }) {
  const kind = dishKind(recipe)
  return (
    <span className={cx('rart', `rart-${size}`, `rart-${kind}`, className)} role="img" aria-label={`Ilustración: ${DISH_LABEL[kind].toLowerCase()}`}>
      <svg viewBox="0 0 48 48" aria-hidden="true">{ART[kind]}</svg>
    </span>
  )
}
