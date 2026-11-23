import type { ReactElement } from 'react'
import { dishKind, DISH_LABEL, type DishKind } from '../../core/dishKind'
import { cx } from '../cx'
import './RecipeArt.css'

/**
 * Platos ilustrados vistos desde arriba, uno por tipo. Los degradados se definen una sola vez (`PlateDefs`, en App):
 * repetirlos en cada plato duplicaría identificadores. Los colores de la comida no cambian con el tema.
 */
const G = (x: number, y: number, a: number, k: number, children: ReactElement) => <g key={`${x}-${y}-${a}`} transform={`translate(${x} ${y}) rotate(${a}) scale(${k})`}>{children}</g>
const leaf = (x: number, y: number, a: number, k = 1, c = '#3E8E4B') => G(x, y, a, k, <><path d="M0 0C-7-8-5-20 0-25 5-20 7-8 0 0z" fill={c} /><path d="M0-2v-17" stroke="#fff" strokeOpacity=".45" fill="none" /></>)
const ring = (n: number, r: number, f: (x: number, y: number, i: number) => ReactElement, off = 0) =>
  Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + off; return f(Math.round(100 + Math.cos(a) * r), Math.round(98 + Math.sin(a) * r), i) })
const spiral = (n: number, step: number, f: (x: number, y: number, i: number) => ReactElement) =>
  Array.from({ length: n }, (_, i) => { const a = i * 2.4, r = 6 + Math.sqrt(i) * step; return f(Math.round(100 + Math.cos(a) * r), Math.round(98 + Math.sin(a) * r), i) })

const FOOD: Record<DishKind, ReactElement> = {
  sopa: <>
    <circle cx="100" cy="98" r="66" fill="#B2321A" /><circle cx="100" cy="97" r="64" fill="url(#pl-sopa)" />
    <path d="M50 78c18-28 60-38 92-14-22-4-40 4-58 12-14 6-26 6-34 2z" fill="#fff" opacity=".16" />
    <path d="M60 112c14 22 52 28 76 4" stroke="#FBD56E" strokeWidth="4" fill="none" opacity=".9" />
    <g stroke="#000" strokeOpacity=".12" strokeWidth="1">
      <rect x="80" y="84" width="17" height="17" rx="4" fill="#F3D79B" transform="rotate(16 88 92)" /><rect x="106" y="92" width="15" height="15" rx="4" fill="#E9C685" transform="rotate(-18 113 99)" /><rect x="92" y="106" width="14" height="14" rx="4" fill="#F7E2B2" transform="rotate(34 99 113)" />
    </g>
    <g fill="#78B955"><rect x="72" y="102" width="10" height="10" rx="3" /><rect x="112" y="76" width="10" height="10" rx="3" /><rect x="124" y="108" width="9" height="9" rx="3" /></g>
    {leaf(98, 78, -24, 0.8)}{leaf(99, 78, 24, 0.8, '#57A85C')}
  </>,
  huevo: <>
    <path d="M100 102 152 70a61 61 0 1 0 6 52z" fill="#000" opacity=".16" /><path d="M100 101 152 69a61 61 0 1 0 5 52z" fill="#C9831B" /><path d="M100 97 150 66a59 59 0 1 0 6 51z" fill="url(#pl-huevo)" />
    <path d="m100 97 50-31 3 5-53 34 57 16-1 6-56-22z" fill="#FBE6A6" />
    <g fill="#D98F22" opacity=".75"><path d="M60 68c10-9 24-9 27-3 2 6-9 13-19 13-9 1-14-4-8-10zM54 104c7-5 19-2 20 5s-9 12-16 9-10-10-4-14zM92 128c9-6 23-4 24 3s-12 11-20 9-11-8-4-12zM100 52c8-5 19-3 20 2s-9 9-16 8-10-7-4-10z" /></g>
    <g fill="#FFF0B8"><ellipse cx="84" cy="92" rx="8" ry="6" /><ellipse cx="78" cy="134" rx="6" ry="4" /><ellipse cx="126" cy="118" rx="6" ry="5" /><circle cx="48" cy="88" r="4" /><circle cx="90" cy="44" r="4" /></g>
    {leaf(166, 78, 34)}{leaf(168, 80, 78, 0.9, '#57A85C')}{leaf(166, 78, -6, 0.8, '#2F7A40')}
  </>,
  arroz: <>
    <circle cx="100" cy="98" r="72" fill="#3C3A3A" /><circle cx="100" cy="98" r="64" fill="#EDB02F" /><circle cx="100" cy="97" r="60" fill="#F6C649" />
    <g fill="#E3A11F">{spiral(46, 7.4, (x, y, i) => <ellipse key={i} cx={x} cy={y} rx="3.6" ry="1.5" transform={`rotate(${i * 47} ${x} ${y})`} />)}</g>
    {([[72, 70, -30], [130, 74, 40], [128, 124, 130], [70, 124, 210]] as const).map(([x, y, a]) => G(x, y, a, 1, <><path d="M-17 4C-12-14 12-14 17 4 8 10-8 10-17 4z" fill="#28303C" /><path d="M-11 3C-7-6 7-6 11 3c-6 4-16 4-22 0z" fill="#F08A3C" /></>))}
    {([[100, 64, 0], [100, 128, 180]] as const).map(([x, y, a]) => G(x, y, a, 1, <path d="M-16 4a16 13 0 0 1 32-2c-6-4-10-3-13 1-5-4-12-4-19 1z" fill="#F0704E" stroke="#fff" strokeOpacity=".5" strokeWidth="1.5" />))}
    <g fill="#5BA14A">{([[86, 92], [112, 90], [104, 106], [90, 108], [120, 102], [78, 98]] as const).map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.4" />)}</g>
    <path d="M92 84c8-4 18-2 20 2M86 100c6 6 14 8 22 6" stroke="#D3402B" strokeWidth="4" fill="none" />
  </>,
  ensalada: <>
    {ring(9, 44, (x, y, i) => G(x, y, i * 40 + 90, 1.5, <path d="M0 14c-13-4-18-16-12-24 4 3 6 1 12-3 6 4 8 6 12 3 6 8 1 20-12 24z" fill={['#6DB552', '#8CCB62', '#4E9A45'][i % 3]} />))}
    {ring(6, 22, (x, y, i) => G(x, y, i * 60, 1.4, <path d="M0 14c-13-4-18-16-12-24 4 3 6 1 12-3 6 4 8 6 12 3 6 8 1 20-12 24z" fill={['#9AD573', '#79C157'][i % 2]} />), 0.5)}
    {([[72, 78], [128, 88], [94, 130], [118, 62]] as const).map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="13" fill="#D93B2B" /><circle cx={x} cy={y} r="9.5" fill="#F06A52" /><path d={`M${x - 6} ${y}h12M${x} ${y - 6}v12`} stroke="#FBD3B8" strokeWidth="2" /></g>)}
    {([[106, 108], [70, 112]] as const).map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="12" fill="#CFE9B5" /><circle cx={x} cy={y} r="12" fill="none" stroke="#4E9A45" strokeWidth="2.5" /><circle cx={x} cy={y} r="5" fill="#E9F6D8" /></g>)}
    <g fill="none" stroke="#B05C9B" strokeWidth="3"><path d="M96 80a12 9 0 1 0 14 8M128 116a10 8 0 1 0 10-10" /></g><g fill="#2E2A33"><ellipse cx="92" cy="96" rx="6" ry="5" /><ellipse cx="134" cy="112" rx="6" ry="5" /></g>
  </>,
  pasta: <>
    <g fill="none" stroke="#E9B44C" strokeWidth="7">{[56, 46, 36, 26, 16].map((r, i) => <path key={r} d={`M${100 - r} ${100 - i * 2}a${r} ${r * 0.86} 0 1 1 ${r * 1.5} ${r * 0.72}`} stroke={i % 2 ? '#F6D07A' : '#E9B44C'} />)}</g>
    <g fill="none" stroke="#F6D07A" strokeWidth="5"><path d="M48 112c20 30 70 34 98 8M56 74c24-28 66-26 86-2M64 120c14-6 22 10 40 4s18-12 34-8" /></g>
    <path d="M76 92c4-16 24-22 38-14 16 8 16 26 4 34-14 8-30 6-38-4-4-5-5-10-4-16z" fill="#C93A22" /><path d="M84 90c6-10 20-12 28-6 10 8 6 18-4 22-12 4-28-4-24-16z" fill="#E4573A" />
    {([[86, 100], [112, 92], [100, 112]] as const).map(([x, y]) => <circle key={x} cx={x} cy={y} r="7" fill="#8C3B22" />)}
    {leaf(104, 92, -30, 0.9)}{leaf(104, 92, 40, 0.8, '#57A85C')}
    <g fill="#FFF6DF">{([[80, 80], [122, 108], [96, 72], [116, 76], [84, 116]] as const).map(([x, y]) => <rect key={x} x={x} y={y} width="6" height="3" rx="1.5" />)}</g>
  </>,
  legumbres: <>
    <circle cx="100" cy="98" r="66" fill="#7A3B1E" /><circle cx="100" cy="97" r="63" fill="#A4562C" />
    {spiral(60, 7.2, (x, y, i) => <g key={i}><ellipse cx={x} cy={y} rx="7" ry="5.5" fill={['#C98445', '#B8703A', '#D79A58'][i % 3]} transform={`rotate(${i * 40} ${x} ${y})`} /><ellipse cx={x - 2} cy={y - 2} rx="2" ry="1.2" fill="#fff" opacity=".4" /></g>)}
    {([[74, 74], [130, 92], [96, 130]] as const).map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="11" fill="#D9621F" /><circle cx={x} cy={y} r="7" fill="#F08A3C" /></g>)}
    {([[118, 66], [68, 112]] as const).map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="12" fill="#9C2C22" /><circle cx={x} cy={y} r="9" fill="#C24A35" /><circle cx={x - 2} cy={y - 2} r="2" fill="#F0C0A8" /></g>)}
    {leaf(106, 104, -20, 0.9)}{leaf(106, 104, 30, 0.8, '#57A85C')}
  </>,
  pescado: <>
    {leaf(60, 120, -60, 1.1)}{leaf(64, 128, -100, 1, '#57A85C')}{leaf(138, 74, 60, 1.1)}
    <path d="M36 102c26-38 78-44 106-12l24-18c-2 18-2 34 2 52l-28-14c-30 30-80 26-104-8z" fill="#6E8FA6" /><path d="M42 100c26-30 70-34 94-8-28 2-60 4-94 8z" fill="#8FB0C4" /><path d="M42 102c30 26 68 28 94 4-28-4-60-6-94-4z" fill="#D8E6EE" />
    <g stroke="#567489" strokeWidth="2.5" fill="none"><path d="M82 78c8 14 8 32 0 46M100 74c8 16 8 36 0 52M118 78c6 14 6 30 0 42" /></g><circle cx="56" cy="96" r="5" fill="#fff" /><circle cx="56" cy="96" r="2.6" fill="#1D2A33" />
    {([[92, 148], [124, 140]] as const).map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="14" fill="#F6D33C" /><circle cx={x} cy={y} r="11" fill="#FFF2A8" /><path d={`M${x - 9} ${y}h18M${x} ${y - 9}v18M${x - 6} ${y - 6}l12 12M${x + 6} ${y - 6}l-12 12`} stroke="#F2C728" strokeWidth="1.6" /></g>)}
  </>,
  carne: <>
    {leaf(56, 134, -40, 1.1)}{leaf(60, 140, -80, 1, '#57A85C')}
    <path d="M58 78c14-28 60-34 82-10 18 20 10 56-16 64-22 6-30-8-46-12-22-6-30-22-20-42z" fill="#6E2F1C" /><path d="M66 80c14-22 50-26 68-6 14 18 6 44-14 50-18 4-26-8-40-12-18-4-24-16-14-32z" fill="#97472A" />
    <g stroke="#4B1E12" strokeWidth="5"><path d="M72 104l26-40M92 116l32-48M114 122l22-34" /></g><path d="M120 84c8-2 14 4 12 12s-12 8-14 2 0-12 2-14z" fill="#F3DCC4" />
    {([[84, 148], [108, 152], [132, 144], [148, 126]] as const).map(([x, y], i) => <rect key={x} x={x - 12} y={y - 5} width="26" height="10" rx="4" fill={i % 2 ? '#F2C04A' : '#E5A93A'} transform={`rotate(${-20 + i * 24} ${x} ${y})`} />)}
  </>,
  verdura: <>
    {([[74, 74, 1.1], [128, 112, 1.2], [80, 130, 0.9]] as const).map(([x, y, k]) => G(x, y, 0, k, <><path d="M-5 0h10l3 20h-16z" fill="#9CCB7A" /><circle cx="-12" cy="-4" r="11" fill="#3E8E4B" /><circle cx="10" cy="-6" r="12" fill="#4E9A45" /><circle cx="0" cy="-14" r="12" fill="#5FAF55" /><circle cx="-4" cy="-16" r="4" fill="#79C36B" /></>))}
    {([[118, 66], [106, 92], [132, 80], [98, 118], [58, 104]] as const).map(([x, y], i) => <g key={x}><circle cx={x} cy={y} r={i % 2 ? 10 : 12} fill="#E5701F" /><circle cx={x} cy={y} r={i % 2 ? 6 : 8} fill="#F59546" /></g>)}
    <g fill="none" stroke="#D93B2B" strokeWidth="6"><path d="M88 96c-4 10 2 20 12 20M116 134c10 2 18-4 18-14" /></g><g fill="#B86BB0"><circle cx="66" cy="128" r="7" /><circle cx="140" cy="94" r="6" /></g>
  </>,
  postre: <>
    <circle cx="100" cy="104" r="54" fill="#000" opacity=".1" /><circle cx="100" cy="98" r="54" fill="#C78A4B" /><circle cx="100" cy="96" r="48" fill="#FBEBD2" />
    <path d="M60 84c6-24 40-38 64-22 20 12 24 40 8 56-18 18-52 14-64-6-6-8-10-18-8-28z" fill="#E96A8D" /><path d="M72 84c8-16 32-24 48-12 12 10 14 26 4 36-12 12-36 8-46-4-6-6-8-14-6-20z" fill="#F58BA6" />
    {([[86, 82], [116, 84], [100, 108]] as const).map(([x, y]) => G(x, y, 0, 1, <><path d="M0 14C-14 4-14-10 0-8 14-10 14 4 0 14z" fill="#D8262F" /><path d="M-6-8 0-13l6 5-6 3z" fill="#4E9A45" /><g fill="#FFD98A"><circle cx="-4" cy="0" r="1.2" /><circle cx="4" cy="-1" r="1.2" /><circle cx="0" cy="5" r="1.2" /></g></>))}
    <g fill="#4A57B5"><circle cx="120" cy="106" r="6" /><circle cx="82" cy="104" r="5" /><circle cx="102" cy="66" r="5" /></g>{leaf(124, 72, 30, 0.8, '#57A85C')}
  </>,
  otro: <>
    <path d="M56 92c4-28 36-42 62-30 26 12 34 44 14 62-22 20-60 14-72-8-4-8-6-16-4-24z" fill="#D9A25B" /><path d="M66 90c6-20 30-30 50-20 20 10 24 34 8 48-18 14-46 8-56-8-4-6-4-14-2-20z" fill="#EBC07E" />
    <g fill="#B8793A"><circle cx="84" cy="86" r="6" /><circle cx="112" cy="84" r="7" /><circle cx="98" cy="108" r="6" /><circle cx="124" cy="104" r="5" /></g>
    {leaf(96, 92, -20, 1)}{leaf(97, 92, 26, 0.9, '#57A85C')}<circle cx="82" cy="110" r="8" fill="#D93B2B" /><circle cx="80" cy="108" r="3" fill="#F06A52" />
  </>,
}

/** Degradados compartidos por todos los platos. Se pinta una vez en la raíz de la app. */
export function PlateDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute' }}>
      <defs>
        <radialGradient id="pl-rim" cx=".38" cy=".3" r=".85"><stop stopColor="#fff" /><stop offset="1" stopColor="#E4E2DD" /></radialGradient>
        <radialGradient id="pl-well"><stop offset=".9" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".1" /></radialGradient>
        <radialGradient id="pl-sh"><stop offset=".86" stopColor="#000" stopOpacity=".26" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
        <radialGradient id="pl-sopa" cx=".38" cy=".32" r=".8"><stop stopColor="#FF8257" /><stop offset=".65" stopColor="#E8502B" /><stop offset="1" stopColor="#C43A1C" /></radialGradient>
        <radialGradient id="pl-huevo" cx=".4" cy=".35" r=".75"><stop stopColor="#FFDB73" /><stop offset=".7" stopColor="#F5BC3C" /><stop offset="1" stopColor="#E09A24" /></radialGradient>
      </defs>
    </svg>
  )
}

export function Plate({ kind, className }: { kind: DishKind; className?: string }) {
  return (
    <svg className={cx('plate', className)} viewBox="0 0 200 200" aria-hidden="true">
      <ellipse cx="102" cy="107" rx="97" ry="93" fill="url(#pl-sh)" /><circle cx="100" cy="98" r="92" fill="url(#pl-rim)" /><circle cx="100" cy="98" r="83" fill="none" stroke="#000" strokeOpacity=".06" strokeWidth="1.5" />
      <circle cx="100" cy="98" r="72" fill="#F3F0E9" /><circle cx="100" cy="98" r="72" fill="url(#pl-well)" />
      <g strokeWidth="0">{FOOD[kind]}</g>
    </svg>
  )
}

/** Ilustración de una receta sin foto, según su tipo de plato (docs/PATRONES-UI.md). */
export function RecipeArt({ recipe, size = 'sm', className }: { recipe: { name: string; ingredients: { name: string }[] }; size?: 'sm' | 'lg'; className?: string }) {
  const kind = dishKind(recipe)
  return (
    <span className={cx('rart', `rart-${size}`, className)} role="img" aria-label={`Ilustración: ${DISH_LABEL[kind].toLowerCase()}`}>
      <Plate kind={kind} />
    </span>
  )
}
