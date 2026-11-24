import { memo, useEffect, useRef, useState, type ReactElement } from 'react'
import './Scene.css'

/**
 * Paisaje del estilo Postal: cada tema es un lugar. Los colores salen de los tokens del tema, así que de día y de noche
 * es el mismo dibujo; las nubes y las estrellas se alternan por CSS. Es decorativo.
 * Se dibuja al ancho real de la ventana, sin escalar: en pantallas grandes ampliarlo cortaba el sol y la casa.
 * La casa, el sol y el velero se colocan respecto a la columna de contenido (1160 px), no a la pantalla.
 */
export type Place = 'costa' | 'bosque' | 'lavanda'
const v = (n: string) => `var(--${n})`

const house = (x: number, y: number, k: number) => (
  <g className="home" transform={`translate(${x} ${y}) scale(${k})`}>
    <circle className="night" cx="-14" cy="-18" r="30" fill={v('win')} opacity=".16" /><rect x="24" y="-66" width="10" height="26" fill={v('roof')} /><path d="M-34 0v-32L0-60l34 28V0z" fill={v('wall')} /><path d="M0-60 34-32V0H12v-50z" fill="#000" opacity=".07" />
    <path d="M-41-28 0-62l41 34" fill="none" stroke={v('roof')} strokeWidth="9" /><rect x="-24" y="-27" width="18" height="16" rx="2" fill={v('win')} /><path d="M-15-27v16M-24-19h18" stroke={v('wall')} strokeWidth="2" /><path d="M6 0v-20a8 8 0 0 1 16 0V0z" fill={v('roof')} />
  </g>
)
const cyp = (x: number, y: number, k: number) => <path className="home" key={`${x}`} transform={`translate(${x} ${y}) scale(${k})`} d="M0 0c-13-14-9-48 0-62 9 14 13 48 0 62z" fill={v('tree')} />
const pine = (x: number, y: number, k: number, c: string) => <path key={`${x}-${c}`} transform={`translate(${x} ${y}) scale(${k})`} d="M0-62 13-40H7l11 18h-7l12 20H3v8h-6v-8h-20l12-20h-7l11-18h-6z" fill={c} />

/** Puntos de apoyo del dibujo. En ancho, a la derecha del título y por debajo de la navegación. */
const spots = (W: number) => {
  const wide = W >= 900, col = Math.min(W, W >= 1600 ? 1320 : 1160), c = W / 2
  return { wide, house: wide ? c + col * 0.36 : W * 0.8, sun: wide ? c + col * 0.14 : W > 600 ? W * 0.72 : W * 0.5, boat: wide ? c + col * 0.02 : W > 600 ? W * 0.5 : W * 0.24 }
}

const PLACES: Record<Place, (W: number, H: number, y: number) => ReactElement> = {
  costa: (W, H, y) => {
    const { wide, house: hx, sun: sx, boat: bx } = spots(W)
    return <>
      <path d={`M${sx + 30} ${y}c30-26 60-30 88-12 24-18 52-12 ${wide ? 150 : W * 0.2} 12z`} fill={v('h1')} /><rect y={y} width={W} height={H - y} fill="url(#sc-sea)" />
      <g className="glow" stroke={v('sun')} strokeWidth="3.5" opacity=".6">{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${sx - 26 + i * 5 + (i % 2) * 8} ${y + 8 + i * 9}h${52 - i * 8}`} />)}</g>
      <g stroke="#fff" strokeWidth="2.5" fill="none" className="foam">{([[0.08, 18], [0.22, 36], [0.66, 22], [0.82, 42], [0.36, 14], [0.94, 16]] as const).map(([a, b]) => <path key={a} d={`M${W * a} ${y + b}q6-5 12 0t12 0`} />)}</g>
      <g className="bob"><g transform={`translate(${bx} ${y + (wide ? 30 : 20)})`}><path d="M2-44V-4h26C24-22 14-36 2-44z" fill="#fff" /><path d="M-2-36V-4h-18c2-14 10-26 18-32z" fill={v('roof')} /><path d="M-24 0h54c-4 10-10 13-16 13H-8C-16 13-21 8-24 0z" fill={v('wall')} /></g></g>
      <path d={wide ? `M0 ${H * 0.84}C${W * 0.25} ${H * 0.86} ${hx - 420} ${H * 0.8} ${hx - 160} ${H * 0.7}S${hx + 160} ${H * 0.66} ${W} ${H * 0.68}V${H}H0z` : `M0 ${H * 0.82}c${W * 0.2} 14 ${W * 0.36}-4 ${W * 0.5}-${H * 0.06} ${W * 0.14}-${H * 0.06} ${W * 0.24}-${H * 0.06} ${W * 0.5}-${H * 0.05}v${H}H0z`} fill={v('sand')} />
      {house(hx, H * (wide ? 0.69 : 0.755), wide ? 1.15 : 0.9)}{cyp(hx - (wide ? 68 : 52), H * (wide ? 0.7 : 0.76), wide ? 1.1 : 0.78)}{cyp(hx + (wide ? 66 : 52), H * (wide ? 0.69 : 0.755), wide ? 1.35 : 0.95)}
    </>
  },
  bosque: (W, H, y) => {
    const { wide, house: hx, sun: sx } = spots(W)
    const u = W / 400
    const m = (x: number, w: number, p: number, c: string) => <g key={x}><path d={`M${x} ${y + 40} ${x + w * 0.5} ${p} ${x + w} ${y + 40}z`} fill={c} /><path className="snow" d={`M${x + w * 0.5} ${p}l${w * 0.1} ${(y + 40 - p) * 0.2}-${w * 0.06}-6-${w * 0.05} 12-${w * 0.07}-10z`} fill="#fff" /></g>
    const back = Math.round(16 * u), front = Math.round((wide ? 4.5 : 7) * u)
    return <>
      {wide ? <>{Array.from({ length: Math.ceil(W / 520) }, (_, i) => m(i * 520 - 120, 420, y - [58, 34, 70][i % 3], v(i % 2 ? 'm2' : 'h1')))}{m(hx - 120, 460, y - 88, v('h1'))}{m(sx - 190, 380, y - 22, v('m2'))}</> : <>{m(W * 0.02, W * 0.42, y - 76, v('h1'))}{m(W * 0.26, W * 0.5, y - 40, v('m2'))}{m(W * 0.6, W * 0.5, y - 92, v('h1'))}</>}<rect y={y - 4} width={W} height="44" fill={v('s2')} opacity=".35" />
      {Array.from({ length: back }, (_, i) => pine((i * W) / back + 6, y + 42 + (i % 3) * 4, 0.62 + (i % 4) * 0.13, v('h2')))}
      <path d={`M0 ${y + 40}c${W * 0.3}-20 ${W * 0.6} 16 ${W}-6v${H}H0z`} fill={v('h2')} />
      {Array.from({ length: front }, (_, i) => (i * W) / front).filter((x) => (wide ? Math.abs(x - hx) > 170 : x < W * 0.6 || x > W * 0.94)).map((x, i) => pine(x + 14, H * 0.83 - (i % 2) * 5, 0.95 + (i % 3) * 0.25, v('tree')))}
      {house(hx, H * (wide ? 0.69 : 0.755), wide ? 1.15 : 0.95)}{pine(hx + (wide ? 78 : 56), H * (wide ? 0.69 : 0.755), wide ? 1.5 : 1.15, v('tree'))}
    </>
  },
  lavanda: (W, H, y) => {
    const { wide, house: hx } = spots(W)
    const vx = wide ? W / 2 : W * 0.42, id = 'sc-field', rows = wide ? 31 : 15, mid = (rows - 1) / 2, gap = wide ? Math.max(W * 0.085, 120) : W * 0.17
    const field = `M0 ${y + 12}c${W * 0.3}-16 ${W * 0.7}-12 ${W} 0v${H}H0z`
    return <>
      <path d={`M0 ${y - 12}c${W * 0.2}-40 ${W * 0.36}-10 ${W * 0.5} 0 ${W * 0.18} 12 ${W * 0.3}-40 ${W * 0.5}-14v${H}H0z`} fill={v('h1')} /><path d={field} fill={v('h2')} /><clipPath id={id}><path d={field} /></clipPath>
      <g clipPath={`url(#${id})`}>{Array.from({ length: rows }, (_, i) => <path key={i} d={`M${vx + (i - mid) * gap * 0.1} ${y + 4}L${vx + (i - mid) * gap - gap * 0.27} ${H}h${gap * 0.54}z`} fill={v(i % 2 ? 'r1' : 'r2')} />)}</g>
      {house(hx, y + 34, wide ? 1.15 : 0.9)}{cyp(hx - (wide ? 68 : 50), y + 36, wide ? 1.3 : 0.85)}{cyp(hx + (wide ? 66 : 50), y + 34, wide ? 1.6 : 1.05)}{!wide && <>{cyp(W * 0.1, y + 10, 0.55)}{cyp(W * 0.13, y + 12, 0.42)}</>}
    </>
  },
}

function Drawing({ place, W }: { place: Place; W: number }) {
  const { wide, sun } = spots(W)
  const H = wide ? 400 : 350, y = H * 0.58, cy = y - (wide ? 20 : 26), R = wide ? 42 : 38
  const clouds: [number, number, number][] = wide
    ? [[W / 2 - 300, 176, 0.9], [W / 2 + 320, 118, 1], ...(W > 1500 ? [[120, 130, 1.1], [W - 260, 150, 1.2]] as [number, number, number][] : [])]
    : [[26, 128, 0.85], [300, 116, 0.7]]
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="sc">
      <rect width={W} height={H} fill="url(#sc-sky)" />
      <g className="night">{Array.from({ length: Math.round(W / 24) }, (_, i) => <circle key={i} cx={(i * 97 + 31) % W} cy={(i * 53 + 17) % 150} r={0.9 + (i % 3) * 0.5} fill="#fff" opacity={0.4 + (i % 3) * 0.2} />)}</g>
      <g className="day">{clouds.map(([x, yy, k]) => <g key={x} className="cloud"><path transform={`translate(${x} ${yy}) scale(${k})`} d="M6 26a11 11 0 0 1 4-21 16 16 0 0 1 30-2 12 12 0 0 1 17 12 6 6 0 0 1-2 11z" fill="#fff" opacity=".6" /></g>)}</g>
      <g className="sun"><circle cx={sun} cy={cy} r={R * 1.6} fill={v('sun')} opacity=".16" /><circle cx={sun} cy={cy} r={R * 1.28} fill={v('sun')} opacity=".2" /><circle cx={sun} cy={cy} r={R} fill={v('sun')} /></g>
      {PLACES[place](W, H, y)}
      <rect y={H * 0.82} width={W} height={H * 0.19} fill="url(#sc-fade)" />
    </svg>
  )
}

export const Scene = memo(function Scene({ place, tall }: { place: Place; tall?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(() => Math.max(320, Math.round(document.documentElement.clientWidth)))
  useEffect(() => {
    const el = box.current
    if (!el) return
    const o = new ResizeObserver(([e]) => setW(Math.max(320, Math.round(e.contentRect.width))))
    o.observe(el)
    return () => o.disconnect()
  }, [])
  return (
    <div ref={box} className={tall ? 'scene tall' : 'scene'} aria-hidden="true">
      <svg width="0" height="0" focusable="false" style={{ position: 'absolute' }}><defs>
        <linearGradient id="sc-sky" x2="0" y2="1"><stop stopColor={v('s1')} /><stop offset=".6" stopColor={v('s2')} /></linearGradient>
        <linearGradient id="sc-sea" x2="0" y2="1"><stop stopColor={v('h1')} /><stop offset=".6" stopColor={v('h2')} /></linearGradient>
        <linearGradient id="sc-fade" x2="0" y2="1"><stop stopColor={v('bg')} stopOpacity="0" /><stop offset="1" stopColor={v('bg')} /></linearGradient>
      </defs></svg>
      <Drawing place={place} W={W} />
    </div>
  )
})
