import { useState, useRef, useEffect, useCallback } from 'react'
import { type TabScroll, nextTabScroll, TAB_SCROLL_START } from '../../core/tabScroll'

export function useTabMin(resetKey: string): { min: boolean; expand: () => void } {
  const [min, setMin] = useState(false)
  const state = useRef<TabScroll>({ ...TAB_SCROLL_START })

  const expand = useCallback(() => {
    state.current = { ...state.current, min: false, acc: 0 }
    setMin(false)
  }, [])

  useEffect(() => {
    const q = '(max-width:899px) and (min-height:481px) and (prefers-reduced-motion:no-preference)'
    const mql = window.matchMedia(q)
    if (!mql.matches || document.querySelector('.rdetail')) {
      setMin(false)
      return
    }

    let raf = 0
    const scroll = () => {
      raf = requestAnimationFrame(() => {
        const y = window.scrollY
        const doc = document.documentElement
        const body = document.body
        const maxY = (body?.scrollHeight ?? 0) - (doc?.clientHeight ?? 0)
        const next = nextTabScroll(state.current, y, maxY)
        state.current = next
        setMin(next.min)
      })
    }

    window.addEventListener('scroll', scroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', scroll)
      cancelAnimationFrame(raf)
    }
  }, [])

  useEffect(() => {
    expand()
  }, [resetKey, expand])

  useEffect(() => {
    document.documentElement.classList.toggle('tab-min', min)
    return () => {
      document.documentElement.classList.remove('tab-min')
    }
  }, [min])

  return { min, expand }
}
