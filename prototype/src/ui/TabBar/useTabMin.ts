import { useCallback, useEffect, useRef, useState } from 'react'
import { nextTabScroll, TAB_SCROLL_START, type TabScroll } from '../../core/tabScroll'

const QUERY = '(max-width:899px) and (min-height:481px) and (prefers-reduced-motion:no-preference)'

/** Encoge la barra móvil al bajar. `resetKey` (la pestaña) la expande al cambiar; `enabled` es false si no hay pestaña activa. */
export function useTabMin(resetKey: string, enabled: boolean): { min: boolean; expand: () => void } {
  const [min, setMin] = useState(false)
  const state = useRef<TabScroll>({ ...TAB_SCROLL_START })

  const expand = useCallback(() => {
    state.current = { y: window.scrollY, acc: 0, min: false }
    setMin(false)
  }, [])

  useEffect(() => {
    let raf = 0
    const measure = () => {
      raf = 0
      const root = document.documentElement
      const next = nextTabScroll(state.current, window.scrollY, root.scrollHeight - window.innerHeight)
      const allowed = enabled && window.matchMedia(QUERY).matches && !document.querySelector('.rdetail')
      state.current = allowed ? next : { ...next, min: false }
      setMin(state.current.min)
    }
    const request = () => { if (!raf) raf = requestAnimationFrame(measure) }
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    return () => {
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
      cancelAnimationFrame(raf)
    }
  }, [enabled])

  useEffect(() => { expand() }, [resetKey, enabled, expand])

  useEffect(() => {
    document.documentElement.classList.toggle('tab-min', min)
    return () => document.documentElement.classList.remove('tab-min')
  }, [min])

  return { min, expand }
}
