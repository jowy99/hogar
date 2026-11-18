import { useEffect, useState, type ReactNode } from 'react'
import { cx } from '../cx'
import { HomeButton } from '../HomeButton/HomeButton'
import './LargeTitleHeader.css'

export function LargeTitleHeader({ eyebrow, title, subtitle, actions, leading }: { eyebrow?: string; title: string; subtitle?: ReactNode; actions?: ReactNode; leading?: ReactNode }) {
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
          <h2>{title}</h2>
          {subtitle && <span className="sub">{subtitle}</span>}
        </div>
        {/* En escritorio las acciones van en la línea del título; en móvil, en la barra superior. */}
        {actions && <div className="large-acts">{actions}</div>}
      </header>
    </>
  )
}
