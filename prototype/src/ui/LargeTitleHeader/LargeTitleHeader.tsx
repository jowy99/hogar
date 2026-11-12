import { useEffect, useState, type ReactNode } from 'react'
import { cx } from '../cx'
import './LargeTitleHeader.css'

export function LargeTitleHeader({ eyebrow, title, subtitle, actions }: { eyebrow?: string; title: string; subtitle?: ReactNode; actions?: ReactNode }) {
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
        <div className="ios-nav"><span /><span className="ctitle" aria-hidden="true">{title}</span><span className="acts">{actions}</span></div>
      </div>
      <header className="large">
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h2>{title}</h2>
        {subtitle && <span className="sub">{subtitle}</span>}
      </header>
    </>
  )
}
