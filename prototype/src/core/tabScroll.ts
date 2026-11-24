export interface TabScroll { y: number; acc: number; min: boolean }
export const TAB_SCROLL_START: TabScroll = { y: 0, acc: 0, min: false }
/** Encoge la barra tras bajar 32 px seguidos; la expande al subir 16 px, cerca del inicio o si la página apenas se desplaza. */
export function nextTabScroll(prev: TabScroll, rawY: number, maxY: number): TabScroll {
  const y = Math.max(0, Math.min(rawY, Math.max(0, maxY)))
  const d = y - prev.y
  const acc = d === 0 ? prev.acc : Math.sign(d) === Math.sign(prev.acc) ? prev.acc + d : d
  if (y < 24 || maxY < 240 || acc <= -16) return { y, acc, min: false }
  return { y, acc, min: prev.min || acc >= 32 }
}
