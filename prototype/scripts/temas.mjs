// Genera src/themes/temas.css y src/themes/temas.ts desde los colores aprobados (docs/bocetos/2026-11-23-estilos).
// Uso: node scripts/temas.mjs. Los tonos derivados se ajustan en OKLCH hasta cumplir el contraste; si un par fijo no cumple, falla.
import { writeFileSync } from 'node:fs'

const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)
const rgb2hex = (c) => '#' + c.map((x) => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, '0')).join('')
const lab2lin = (L, a, b) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
}
const rgb2lab = (h) => {
  const [r, g, b] = hex2rgb(h).map(lin)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
const oklch = (L, C, H) => {
  for (; C > 0; C -= 0.002) {
    const v = lab2lin(L, C * Math.cos((H * Math.PI) / 180), C * Math.sin((H * Math.PI) / 180))
    if (v.every((x) => x >= -1e-4 && x <= 1.0001)) return rgb2hex(v.map((x) => gam(Math.max(0, x))))
  }
  return rgb2hex(lab2lin(L, 0, 0).map((x) => gam(Math.max(0, x))))
}
const mix = (a, b, t) => { const A = rgb2lab(a), B = rgb2lab(b); return rgb2hex(lab2lin(...A.map((x, i) => x + (B[i] - x) * t)).map((x) => gam(Math.max(0, x)))) }
const lum = (h) => { const [r, g, b] = hex2rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }
/** Primer tono, moviendo L, que cumple `t` contra todos los fondos. */
const fit = (L, C, H, bgs, t, d) => { for (let l = L; l > 0.05 && l < 0.99; l += d * 0.01) { const c = oklch(l, C, H); if (bgs.every((b) => contrast(c, b) >= t)) return c } throw new Error(`sin tono para ${[L, C, H]}`) }

const RECIPE = { rojo: 25, naranja: 48, ambar: 75, lima: 125, verde: 150, turquesa: 190, celeste: 225, azul: 258, violeta: 295, fucsia: 330, rosa: 5, gris: null }

const T = {
  costa: { skin: 'postal', label: 'Costa', l: { sand: '#F7E6C6', bg: '#EAF4F6', surface: '#FFFFFF', fg: '#10333F', muted: '#4B6973', accent: '#0B6A84', tint: '#E4F1F4', sh: 'rgb(20 80 100/.28)', skyfg: '#0B3443', control: '#78949d', s1: '#8FD3E8', s2: '#FBE3C8', sun: '#FF8A5B', h1: '#6FBBD0', h2: '#3E9DB8', wall: '#FFFFFF', roof: '#E5623A', win: '#FFD27A', tree: '#1F7A73' }, d: { sand: '#2B4A57', bg: '#12293A', surface: '#1C3A4E', fg: '#E6F2F6', muted: '#9DB8C4', accent: '#6FD0E6', tint: '#28495E', sh: 'rgb(0 0 0/.5)', skyfg: '#F1FAFD', control: '#8aa7b5', s1: '#0E2340', s2: '#2A5878', sun: '#FDF3D0', h1: '#1F5573', h2: '#174560', wall: '#C9DCE4', roof: '#B4553A', win: '#FFC85A', tree: '#0C3340' } },
  bosque: { skin: 'postal', label: 'Bosque', l: { m2: '#83B37E', bg: '#F0F4EA', surface: '#FFFFFF', fg: '#1D3021', muted: '#566857', accent: '#2C6B3C', tint: '#E9F1E2', sh: 'rgb(40 80 40/.25)', skyfg: '#1B3322', control: '#84957f', s1: '#CFE5C4', s2: '#FBF0C9', sun: '#F7B23B', h1: '#9CC58B', h2: '#62A065', wall: '#FFF8E8', roof: '#A9482B', win: '#FFD36B', tree: '#23603A' }, d: { m2: '#234C3A', bg: '#18281D', surface: '#22372A', fg: '#E7F1E6', muted: '#A2B8A3', accent: '#8AD48F', tint: '#2E4836', sh: 'rgb(0 0 0/.5)', skyfg: '#F2F9EE', control: '#8ca78f', s1: '#132A2A', s2: '#3A6450', sun: '#F8F0CC', h1: '#2B5A41', h2: '#1F4732', wall: '#D5D9C4', roof: '#8E4730', win: '#FFC85A', tree: '#0D2A1B' } },
  lavanda: { skin: 'postal', label: 'Lavanda', l: { r1: '#9A79D6', r2: '#7C58BF', bg: '#F5F1FA', surface: '#FFFFFF', fg: '#2E2145', muted: '#675B7C', accent: '#6A45A8', tint: '#F0E9FA', sh: 'rgb(80 50 130/.24)', skyfg: '#33204F', control: '#9486a8', s1: '#D9C8F3', s2: '#FFDCD2', sun: '#FF8F7A', h1: '#B79BE0', h2: '#8E6CC7', wall: '#FFFFFF', roof: '#C4557A', win: '#FFD27A', tree: '#4B8268' }, d: { r1: '#4F3A86', r2: '#3C2B6E', bg: '#231B3D', surface: '#31274F', fg: '#F0EAFB', muted: '#B5A8CF', accent: '#C6A6FF', tint: '#413564', sh: 'rgb(0 0 0/.5)', skyfg: '#F8F3FF', control: '#9f90bb', s1: '#1B1440', s2: '#6A4590', sun: '#FFEFD6', h1: '#4B3580', h2: '#38276A', wall: '#D9CDEB', roof: '#A04669', win: '#FFC85A', tree: '#1C2C3C' } },
  citrico: { skin: 'mosaico', label: 'Cítrico', l: { bg: '#FFFDF7', surface: '#FFFFFF', fg: '#1C1A14', muted: '#5E5A4E', ink: '#1C1A14', c1: '#FFC93C', c2: '#FF8D5C', c3: '#A8E06C', c4: '#BFE3FF', c5: '#E6DBFF', bar: '#1C1A14', barmu: '#B7B2A4', barfg: '#FFC93C', accent: '#1C1A14' }, d: { bg: '#2A2721', surface: '#36322A', fg: '#FBF6E6', muted: '#B8B2A0', ink: '#17150F', c1: '#F2BC35', c2: '#F0804F', c3: '#97CE5E', c4: '#9FCBEC', c5: '#C9BBEC', bar: '#3A362D', barmu: '#B4AE9C', barfg: '#FFC93C', accent: '#FFC93C' } },
  sorbete: { skin: 'mosaico', label: 'Sorbete', l: { bg: '#FFF8FA', surface: '#FFFFFF', fg: '#33132A', muted: '#70546A', ink: '#33132A', c1: '#FFB3C7', c2: '#FFCF9E', c3: '#C7B8FF', c4: '#B5EBDD', c5: '#FFE7A8', bar: '#33132A', barmu: '#C3A8BB', barfg: '#FFB3C7', accent: '#33132A' }, d: { bg: '#321F2E', surface: '#40293B', fg: '#FFEFF5', muted: '#C2A9BA', ink: '#2A1023', c1: '#F49DB5', c2: '#F2BD88', c3: '#B5A4F2', c4: '#9DD9C9', c5: '#EBD08F', bar: '#472E41', barmu: '#C6AEBF', barfg: '#FFB3C7', accent: '#FFB3C7' } },
  oceano: { skin: 'mosaico', label: 'Océano', l: { bg: '#F7FBFF', surface: '#FFFFFF', fg: '#0A2347', muted: '#48607F', ink: '#0A2347', c1: '#7CC6FF', c2: '#FFD98A', c3: '#8EE3D0', c4: '#C9D4FF', c5: '#FFC9BD', bar: '#0A2347', barmu: '#9FB4D0', barfg: '#7CC6FF', accent: '#0A2347' }, d: { bg: '#172A45', surface: '#20385A', fg: '#EAF3FF', muted: '#A3B6D0', ink: '#071A36', c1: '#69B4EE', c2: '#EEC673', c3: '#79CFBC', c4: '#AFBDF0', c5: '#EDAF9F', bar: '#213A5C', barmu: '#A3B6D2', barfg: '#7CC6FF', accent: '#7CC6FF' } },
  azafran: { skin: 'mosaico', label: 'Azafrán', l: { bg: '#FFFEFB', surface: '#FFFFFF', fg: '#2A1B0B', muted: '#6B5A45', accent: '#A34410', hero: '#F3A52B', herofg: '#2A1503' }, d: { bg: '#2B2116', surface: '#372B1E', fg: '#F8EEDD', muted: '#BDAA8E', accent: '#F8B34A', hero: '#8A4B0A', herofg: '#FFF3DE' } },
  oliva: { skin: 'mosaico', label: 'Oliva', l: { bg: '#FDFEF9', surface: '#FFFFFF', fg: '#1E2413', muted: '#5B644B', accent: '#4B611A', hero: '#5E7426', herofg: '#FBFDEB' }, d: { bg: '#21271A', surface: '#2C3323', fg: '#F0F4E2', muted: '#AEB79A', accent: '#BBD26E', hero: '#3B4A17', herofg: '#F5F9E0' } },
  cobalto: { skin: 'mosaico', label: 'Cobalto', l: { bg: '#FCFDFF', surface: '#FFFFFF', fg: '#0D1838', muted: '#515C7C', accent: '#1D44C4', hero: '#2450DB', herofg: '#FFFFFF' }, d: { bg: '#18213A', surface: '#212C4A', fg: '#EBF0FF', muted: '#A4AFCE', accent: '#93AEFF', hero: '#1B3798', herofg: '#F3F6FF' } },
}

/** Dirección «Aire» (24-11-2026): una base neutra para todos; cada tema pone solo su acento y, en Postal, el paisaje de Hoy. */
const ACENTO = {
  costa: ['#0A6C88', '#62C5E0'], bosque: ['#2C6B3C', '#8AD48F'], lavanda: ['#6A45A8', '#C6A6FF'],
  citrico: ['#9A5200', '#FFBF4D'], sorbete: ['#A83260', '#FF9DB8'], oceano: ['#0B5FC4', '#6DB3FF'],
  azafran: ['#B0470C', '#FFAB5C'], oliva: ['#4B611A', '#BBD26E'], cobalto: ['#1D44C4', '#93AEFF'],
}
const PAISAJE = ['sand', 'm2', 'r1', 'r2', 's1', 's2', 'sun', 'h1', 'h2', 'wall', 'roof', 'win', 'tree', 'skyfg']

function tokens(x, dark, id) {
  const t = Object.fromEntries(PAISAJE.filter((n) => x[n]).map((n) => [n, x[n]]))
  t.accent = ACENTO[id][dark ? 1 : 0]
  t.bg = mix(dark ? '#050506' : '#F2F2F5', t.accent, dark ? 0.03 : 0.02)
  t.surface = dark ? '#1C1C1F' : '#FFFFFF'
  t.fg = dark ? '#F5F5F7' : '#111214'
  t.sh = dark ? 'rgb(0 0 0 / .5)' : 'rgb(17 18 20 / .18)'
  const bg = [t.bg, t.surface]
  t['tint-bg'] = mix(t.surface, t.accent, dark ? 0.16 : 0.1)
  t.fill = dark ? '#2A2A2F' : '#ECECF0'
  t.sunk = mix(t.bg, t.fg, dark ? 0.1 : 0.06); t.side = t.bg
  t.muted = fit(dark ? 0.68 : 0.52, 0.008, 265, [...bg, t['tint-bg'], t.sunk, t.fill], 4.6, dark ? 1 : -1)
  t.line = dark ? '#34343A' : '#E1E1E7'; t.sep = dark ? '#2F2F35' : '#EAEAEF'
  t['accent-fg'] = contrast(t.accent, '#ffffff') >= 4.5 ? '#ffffff' : mix(t.bg, '#000000', 0.55)
  if (contrast(t['accent-fg'], t.accent) < 4.5) t['accent-fg'] = '#101010'
  const [, a, b] = rgb2lab(t.fg); const hue = (Math.atan2(b, a) * 180) / Math.PI
  t.control = t.control && bg.every((c) => contrast(t.control, c) >= 3.05) ? t.control : fit(dark ? 0.6 : 0.64, 0.02, hue, bg, 3.05, dark ? 1 : -1)
  t['warn-bg'] = dark ? mix(t.surface, '#E8853F', 0.16) : mix(t.surface, '#E8853F', 0.12)
  const all = [...bg, t['tint-bg'], t.sunk, t.fill]
  t.warn = fit(dark ? 0.78 : 0.5, 0.12, 48, [...all, t['warn-bg']], 4.6, dark ? 1 : -1)
  t.danger = fit(dark ? 0.75 : 0.52, dark ? 0.13 : 0.19, 26, all, 4.6, dark ? 1 : -1)
  t.ok = fit(dark ? 0.78 : 0.52, 0.13, 150, all, 4.6, dark ? 1 : -1)
  // Sin un color por área: compiten con los platos y con la acción principal.
  for (const k of ['hoy', 'tareas', 'menu', 'compra', 'agenda', 'recetas']) t['c-' + k] = t.accent
  t['c-ajustes'] = t.muted
  // Nombres de los estilos anteriores, ya neutros; se retiran al repasar cada pantalla.
  t.hero = t.bg; t.herofg = t.fg; t.ink = t.fg
  for (const c of ['c1', 'c2', 'c3', 'c4', 'c5']) t[c] = t.surface
  for (const [k, h] of Object.entries(RECIPE)) t['rc-' + k] = fit(dark ? 0.72 : 0.62, h === null ? 0.01 : 0.17, h ?? 0, all, 3.05, dark ? 1 : -1)
  t['seg-lens'] = dark ? '#3B3B41' : '#FFFFFF'
  t.press = dark ? 'rgb(255 255 255 / .07)' : 'rgb(0 0 0 / .05)'
  // Navegación: color propio, opaco y claramente distinto del fondo y de las tarjetas.
  t.nav = t.bar ?? (dark ? mix(t.surface, t.fg, 0.14) : mix(t.fg, t.accent, 0.35))
  t['nav-mu'] = t.barmu && contrast(t.barmu, t.nav) >= 4.6 ? t.barmu : mix(t.nav, '#ffffff', dark ? 0.78 : 0.72)
  t['nav-on'] = t.barfg ?? (dark ? t.accent : t.s2 ?? t.hero ?? t.accent)
  if (contrast(t['nav-on'], t.nav) < 4.6) t['nav-on'] = mix(t['nav-on'], '#ffffff', 0.7)
  t['nav-ink'] = contrast('#0d1216', t['nav-on']) >= 4.5 ? '#0d1216' : '#ffffff'
  return t
}

const bad = []
const check = (name, t) => {
  const need = (a, b, min) => { if (contrast(t[a], t[b]) < min) bad.push(`${name} ${a}/${b} ${contrast(t[a], t[b]).toFixed(2)} < ${min}`) }
  for (const b of ['bg', 'surface', 'tint-bg', 'sunk', 'fill']) { need('fg', b, 4.5); need('muted', b, 4.5) }
  for (const b of ['bg', 'surface', 'tint-bg', 'seg-lens']) need('accent', b, 4.5)
  for (const b of ['bg', 'surface', 'fill', 'tint-bg']) for (const a of ['danger', 'warn', 'ok']) need(a, b, 4.5)
  for (const b of ['bg', 'surface']) need('control', b, 3)
  need('accent-fg', 'accent', 4.5)
  if (t.skyfg) { need('skyfg', 's1', 4.5); need('skyfg', 's2', 4.5) }
  if (t.hero) need('herofg', 'hero', 4.5)
  if (t.ink) for (const c of ['c1', 'c2', 'c3', 'c4', 'c5']) need('ink', c, 4.5)
  need('nav-mu', 'nav', 4.5); need('nav-on', 'nav', 4.5); need('nav-ink', 'nav-on', 4.5)
}

let css = '/* Generado por scripts/temas.mjs: no editar a mano. */\n'
const meta = []
for (const [id, d] of Object.entries(T)) {
  const l = tokens(d.l, false, id), k = tokens(d.d, true, id)
  check(`${id} claro`, l); check(`${id} oscuro`, k)
  css += `:root[data-look="${id}"]{\n` + Object.keys(l).map((n) => `  --${n}:light-dark(${l[n]},${k[n]});`).join('\n') + '\n}\n'
  const sw = d.skin === 'postal' ? ['s1', 's2', 'h2'] : ['accent', 'bg', 'surface']
  meta.push({ id, skin: d.skin, label: d.label, bg: l.bg, bgDark: k.bg, swatch: sw.map((n) => l[n]), swatchDark: sw.map((n) => k[n]) })
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1) }
writeFileSync(new URL('../src/themes/temas.css', import.meta.url), css)
writeFileSync(new URL('../src/themes/temas.ts', import.meta.url), `// Generado por scripts/temas.mjs: no editar a mano.\nexport type Skin = 'postal' | 'mosaico' | 'revista'\nexport interface Look { id: string; skin: Skin; label: string; bg: string; bgDark: string; swatch: string[]; swatchDark: string[] }\nexport const LOOKS: Look[] = ${JSON.stringify(meta, null, 2)}\nexport const RECIPE_COLORS = ${JSON.stringify(Object.keys(RECIPE))} as const\nexport type RecipeColor = (typeof RECIPE_COLORS)[number]\n`)
console.log('ok', meta.length)
