import { useEffect, useState, type ReactNode } from 'react'
import { cx } from '../cx'
import { HomeButton } from '../HomeButton/HomeButton'
import './LargeTitleHeader.css'

/** `display`: titular que se ve en lugar del título; el título sigue siendo el encabezado para quien usa lector de pantalla. */
export function LargeTitleHeader({ eyebrow, title, display, subtitle, actions, leading }: { eyebrow?: string; title: string; display?: ReactNode; subtitle?: ReactNode; actions?: ReactNode; leading?: ReactNode }) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return (
    <>
      <div className={cx('ios-top', scrolled && 'scrolled')}>
        <div className="ios-nav"><span className="lead">{leading}</span><span className="ctitle" aria-hidden="true">{title}</span><span className="acts">{actions}<HomeButton /></span></div>
      </div>
      <header className="large">
        <div className="large-text">
          {eyebrow && <div className="eyebrow">{eyebrow}</div>}
          <h2 className={display ? 'vh' : undefined}>{title}</h2>
          {display && <p className="td-title">{display}</p>}
          {subtitle && <span className="sub">{subtitle}</span>}
        </div>
        {/* En escritorio las acciones van en la línea del título; en móvil, en la barra superior. */}
        {actions && <div className="large-acts">{actions}</div>}
      </header>
    </>
  )
}
