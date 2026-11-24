// Captura una vista y avisa de contraste, desbordes y separaciones. Uso: npm run capturas -- <vista> [movil|mini|pc] [tema] [claro|oscuro]
// Guarda prototype/.capturas/<vista>-<tamaño>-<tema>-<modo>.jpg. Necesita la demo en http://localhost:5173.
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
const [vista, tam = 'movil', tema = 'costa', modo = 'claro'] = process.argv.slice(2)
const SKIN = { costa: 'postal', bosque: 'postal', lavanda: 'postal', citrico: 'mosaico', sorbete: 'mosaico', oceano: 'mosaico', azafran: 'revista', oliva: 'revista', cobalto: 'revista' }
const SIZE = { mini: [320, 700], tablet: [820, 1100], portatil: [1285, 820], ancho: [1920, 1080], movil: [390, 844], pc: [1440, 900] }
const go = (h) => (p) => p.evaluate((x) => { location.hash = x }, h)
const click = (p, name) => p.getByRole('button', { name }).filter({ visible: true }).first().click()
const V = {
  login: null, registro: async (p) => click(p, 'Crea tu cuenta'),
  'menu-hoy': async (p) => { await go('hoy')(p); await p.waitForTimeout(500); await p.locator('.td-week').evaluate((e) => e.scrollIntoView({ block: 'start' })) },
  hoy: go('hoy'), semana: async (p) => { await go('hoy')(p); await click(p, 'Semana') },
  tareas: go('tareas'), 'nueva-tarea': async (p) => { await go('tareas')(p); await p.waitForTimeout(400); await click(p, /^Añadir( tarea( con detalles)?)?$/) },
  menu: go('menu'), plantillas: async (p) => { await go('menu')(p); await p.waitForTimeout(400); await click(p, 'Plantillas') }, proponer: async (p) => { await go('menu')(p); await p.waitForTimeout(400); await click(p, /Proponer/) },
  compra: go('compra'), 'compra-plan': async (p) => { await go('compra')(p); await p.waitForTimeout(400); await click(p, /Desde el menú|menú/) },
  recetas: go('recetas'), receta: async (p) => { await go('recetas')(p); await p.waitForTimeout(400); await p.getByText('Gazpacho andaluz').first().click() },
  'editar-receta': async (p) => { await V.receta(p); await p.waitForTimeout(400); await click(p, /Editar/) }, ajustes: go('ajustes'),
}
if (!(vista in V)) { console.error('Vistas:', Object.keys(V).join(' ')); process.exit(1) }
const acceso = vista === 'login' || vista === 'registro'
const [width, height] = SIZE[tam]
const b = await chromium.launch()
const p = await (await b.newContext({ viewport: { width, height }, deviceScaleFactor: tam === 'pc' ? 0.7 : 1, colorScheme: modo === 'oscuro' ? 'dark' : 'light', serviceWorkers: 'block', reducedMotion: 'reduce' })).newPage()
p.on('pageerror', (e) => console.log('ERROR JS:', e.message))
await p.addInitScript(([t, s, a]) => { localStorage.setItem('aspecto', `${t}|${s}`); if (!a) localStorage.setItem('sesion', JSON.stringify({ accountId: 'a1a1a1a1-0000-0000-0000-000000000001', name: 'Ana', email: 'prueba@ejemplo.es', method: 'password', since: '2026-11-11T08:00:00.000Z' })) }, [tema, SKIN[tema], acceso])
await p.goto(process.env.BASE ?? 'http://localhost:5173/'); await p.waitForTimeout(900)
if (V[vista]) await V[vista](p)
await p.waitForTimeout(900)
mkdirSync(new URL('../.capturas', import.meta.url), { recursive: true })
const file = new URL(`../.capturas/${vista}-${tam}-${tema}-${modo}.jpg`, import.meta.url).pathname
await p.screenshot({ path: decodeURIComponent(file), type: 'jpeg', quality: 60 })
console.log('CAPTURA:', decodeURIComponent(file))
console.log((await p.evaluate(() => {
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data] }
  const lum = ([r, g, b]) => { const f = (x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
  const out = []
  const scope = document.querySelector('.sheet.open') ?? document.body
  const root = document.documentElement
  if (root.scrollWidth > innerWidth) out.push(`DESBORDE horizontal de ${root.scrollWidth - innerWidth}px`)
  const name = (e) => `${e.tagName.toLowerCase()}.${String(e.className.baseVal ?? e.className).split(' ')[0]} «${(e.textContent ?? '').trim().slice(0, 24)}»`
  for (const e of scope.querySelectorAll('*')) {
    const r = e.getBoundingClientRect()
    if (!r.width || r.bottom < 0 || r.top > innerHeight || e.closest('svg,.vh,[inert]')) continue
    const cs = getComputedStyle(e)
    if (cs.visibility === 'hidden') continue
    if ([...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) {
      const rg = document.createRange(); rg.selectNodeContents(e); const lines = new Set([...rg.getClientRects()].map((q) => Math.round(q.top))).size, txt = e.textContent.trim()
      if (lines > 3 && txt.length / lines < 7) out.push(`APRETADO ${name(e)}: ${lines} líneas para ${txt.length} letras`)
      { const pr = e.parentElement.getBoundingClientRect(), tr = rg.getBoundingClientRect(); if (tr.right > pr.right + 2 && cs.textOverflow !== 'ellipsis' && cs.overflowX === 'visible' && !/auto|scroll/.test(getComputedStyle(e.parentElement).overflowX)) out.push(`SOLAPADO ${name(e)} se sale ${Math.round(tr.right - pr.right)}px`) }
      for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o === 'auto' || o === 'scroll') break; if (o === 'hidden' || o === 'clip') { const ar = a.getBoundingClientRect(), tr = rg.getBoundingClientRect(); if (tr.right > ar.right + 2 && cs.textOverflow !== 'ellipsis') out.push(`RECORTADO ${name(e)}`); break } }
      let n = e, bg = null
      while (n && !bg) { const s = getComputedStyle(n); if (s.backgroundImage !== 'none') break; const c = rgba(s.backgroundColor); if (c[3] > 250) bg = c; n = n.parentElement }
      if (bg && !e.closest('[disabled]')) { const [x, y] = [lum(rgba(cs.color)), lum(bg)].sort((a, z) => z - a), k = (x + 0.05) / (y + 0.05), big = parseFloat(cs.fontSize) >= 24; if (k < (big ? 3 : 4.5)) out.push(`CONTRASTE ${k.toFixed(1)} en ${name(e)}`) }
    }
    if (e.matches('button,a,[role=button],input,select') && (r.height < 44 || r.width < 24) && !e.matches('input[type=checkbox],input[type=radio],.t-open')) out.push(`TÁCTIL ${Math.round(r.width)}x${Math.round(r.height)} en ${name(e)}`)
  }
  const kids = [...scope.querySelectorAll('.content > *, .sheet-body > *, .auth-card > *, .aform > *')].filter((e) => e.getBoundingClientRect().height > 4 && getComputedStyle(e).position !== 'fixed' && getComputedStyle(e).position !== 'absolute')
  kids.forEach((e, i) => { const n = kids[i + 1]; if (n && n.parentElement === e.parentElement) { const g = Math.round(n.getBoundingClientRect().top - e.getBoundingClientRect().bottom); if (g >= 0 && g < 8) out.push(`PEGADOS ${g}px: ${name(e)} y ${name(n)}`); else if (g > 64) out.push(`HUECO ${g}px: ${name(e)} y ${name(n)}`) } })
  return [...new Set(out)].slice(0, 25).join('\n') || 'Sin avisos'
})))
await b.close()
