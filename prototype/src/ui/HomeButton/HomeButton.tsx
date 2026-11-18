import { createContext, useContext, type ReactNode } from 'react'
import { cx } from '../cx'
import './HomeButton.css'

export interface HomeInfo { household: string; initial: string; status: string; offline: boolean; current: boolean; onOpen: () => void }

/** La app lo provee una vez; la cabecera de cada pantalla lo pinta en móvil sin que cada pantalla lo pida. */
export const HomeContext = createContext<HomeInfo | null>(null)
export const useHome = () => useContext(HomeContext)

/** Botón del hogar: abre Ajustes y resume el estado de sincronización. `full` = versión de la barra lateral. */
export function HomeButton({ full }: { full?: boolean }): ReactNode {
  const h = useHome()
  if (!h) return null
  const label = `${h.household}: ${h.status}. Abrir ajustes`
  if (!full) {
    return (
      <button type="button" tabIndex={0} className="homebtn" aria-label={label} aria-current={h.current ? 'page' : undefined} onClick={h.onOpen}>
        <span className="home-av" aria-hidden="true">{h.initial}</span>
        {h.offline && <span className="home-dot off" aria-hidden="true" />}
      </button>
    )
  }
  return (
    <button type="button" tabIndex={0} className={cx('homecard', h.current && 'current')} aria-label={label} aria-current={h.current ? 'page' : undefined} onClick={h.onOpen}>
      <span className="home-av" aria-hidden="true">{h.initial}</span>
      <span className="home-txt">
        <b>{h.household}</b>
        <small><span className={cx('home-dot', h.offline && 'off')} aria-hidden="true" />{h.status} · Ajustes</small>
      </span>
    </button>
  )
}
