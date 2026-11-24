import { useSyncExternalStore } from 'react'
import { LOOKS, type Look } from '../themes/temas'

/**
 * Aspecto elegido por la persona (nueve temas en tres estilos) y modo claro, oscuro o del sistema.
 * `public/theme.js` lo aplica antes de pintar; aquí se cambia en caliente. Se guarda en el dispositivo y, con cuenta real, también en ella.
 */
export type Mode = 'system' | 'light' | 'dark'
export type Titles = 'sans' | 'serif'
const LOOK_KEY = 'aspecto'
const MODE_KEY = 'tema'
const TITLES_KEY = 'titulos'
export const DEFAULT_LOOK = 'costa'

const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const write = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v) } catch { /* sin almacenamiento: vale para esta visita */ } }

const find = (id: string | null | undefined): Look => LOOKS.find((l) => l.id === id) ?? LOOKS.find((l) => l.id === DEFAULT_LOOK)!
const modeOf = (v: string | null | undefined): Mode => (v === 'light' || v === 'dark' ? v : 'system')

let look = find(read(LOOK_KEY)?.split('|')[0])
let mode = modeOf(read(MODE_KEY))
let titles: Titles = read(TITLES_KEY) === 'serif' ? 'serif' : 'sans'
const listeners = new Set<() => void>()
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

function apply() {
  const d = document.documentElement
  d.dataset.look = look.id
  d.dataset.skin = look.skin
  if (titles === 'serif') d.dataset.type = 'serif'; else delete d.dataset.type
  if (mode === 'system') delete d.dataset.theme
  else d.dataset.theme = mode
  for (const m of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    const dark = mode === 'dark' || (mode === 'system' && m.media.includes('dark'))
    m.content = dark ? look.bgDark : look.bg
  }
  listeners.forEach((l) => l())
}
apply()

export const useLook = () => useSyncExternalStore(subscribe, () => look)
export const useMode = () => useSyncExternalStore(subscribe, () => mode)
export const useTitles = () => useSyncExternalStore(subscribe, () => titles)

let saveRemote: ((p: { theme?: string; mode?: Mode }) => void) | null = null
/** Con cuenta real, cada cambio se guarda también en ella. */
export const onLookChange = (fn: typeof saveRemote) => { saveRemote = fn }

export function setLook(id: string) {
  look = find(id)
  write(LOOK_KEY, `${look.id}|${look.skin}`)
  apply()
  saveRemote?.({ theme: look.id })
}
export function setMode(m: Mode) {
  mode = m
  write(MODE_KEY, m === 'system' ? null : m)
  apply()
  saveRemote?.({ mode: m })
}

export function setTitles(t: Titles) {
  titles = t
  write(TITLES_KEY, t === 'sans' ? null : t)
  apply()
}

/** Preferencias de la cuenta al entrar: ganan a las del dispositivo. */
export function adoptPreferences(p: { theme?: unknown; mode?: unknown }) {
  if (typeof p.theme === 'string') { look = find(p.theme); write(LOOK_KEY, `${look.id}|${look.skin}`) }
  if (typeof p.mode === 'string') { mode = modeOf(p.mode); write(MODE_KEY, mode === 'system' ? null : mode) }
  apply()
}
