import { useEffect, type RefObject } from 'react'

/** iOS no encoge la página al salir el teclado: el chat sigue la zona visible para que el campo quede encima. */
export function useChatViewport(ref: RefObject<HTMLElement | null>, on: boolean) {
  useEffect(() => {
    const v = window.visualViewport
    const el = ref.current
    if (!on || !v || !el) return
    const fit = () => {
      const keyboard = window.innerHeight - v.height > 120
      el.style.setProperty('--chat-h', keyboard ? `${v.height}px` : '100dvh')
      el.style.setProperty('--chat-y', keyboard ? `${v.offsetTop}px` : '0px')
      el.toggleAttribute('data-keyboard', keyboard)
    }
    fit()
    v.addEventListener('resize', fit)
    v.addEventListener('scroll', fit)
    return () => { v.removeEventListener('resize', fit); v.removeEventListener('scroll', fit) }
  }, [ref, on])
}
