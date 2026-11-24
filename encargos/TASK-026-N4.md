# TASK-026 (N4) · Barra móvil: se encoge al bajar, como recomienda Apple
FILES: prototype/src/core/tabScroll.ts prototype/src/core/tabScroll.test.ts prototype/src/ui/TabBar/useTabMin.ts prototype/src/ui/TabBar/TabBar.tsx prototype/src/ui/TabBar/TabBar.css prototype/src/ui/QuickAdd/QuickAdd.css
E2E: responsive|teclado|offline|catálogo y detalle|modo cocina|[Cc]ompra|Tareas: arrastrar
COMMIT: feat(nav): la barra móvil se encoge al bajar
PATCH:
PRE:

Diseño cerrado y probado en prototipo: aplícalo tal cual. No leas `REGLAS-UI.md`, no abras imágenes, sin git ni documentos. Si una prueba del encargo falla, corrige el código, nunca la aserción.
Criterios: HIG (se minimiza al bajar; se expande al subir, al llegar arriba y al tocarla; el accesorio pasa a su lado), `frontend-director` (movimiento reducido, foco visible nunca tapado, 44 px), WCAG 2.5.2 y 4.1.2.

1. `core/tabScroll.ts` (lógica pura, sin React ni DOM), exacto:
```ts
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
```
2. `core/tabScroll.test.ts` con `vitest`, 6 casos: bajar 40 px desde 100 encoge; bajar 20 no; subir 16 expande; subir 10 tras encoger no expande; llegar a y=10 expande; con `maxY` 200 nunca encoge. Parte siempre de estados explícitos (`{ y: 100, acc: 0, min: false }`…), y un caso extra: un rebote por debajo del final (`rawY` mayor que `maxY`, seguido de `maxY`) no expande.
3. `ui/TabBar/useTabMin.ts`: hook `useTabMin(resetKey: string): { min: boolean; expand: () => void }`. Estado con `useState(false)` y `useRef<TabScroll>`. Efecto con `scroll` pasivo en `window` y `requestAnimationFrame` (una medida por fotograma, cancelada al limpiar). Solo actúa si `matchMedia('(max-width:899px) and (min-height:481px) and (prefers-reduced-motion:no-preference)').matches` y no existe `document.querySelector('.rdetail')`; si no, deja `min` en false. `expand` pone `min:false` y `acc:0` conservando `y`. Un efecto con `[resetKey]` llama a `expand`. Otro efecto refleja `min` en `document.documentElement.classList.toggle('tab-min', min)` y quita la clase al desmontar.
4. `TabBar.tsx`: `const { min, expand } = useTabMin(value)`. En el botón: `onClick={() => { if (min && it.id === value) { expand(); return } expand(); onChange(it.id) }}`. En `<nav>`: `onFocus={(e) => { if ((e.target as HTMLElement).matches(':focus-visible')) expand() }}`. El botón activo lleva `aria-expanded={it.id === value && min ? false : undefined}`. Los demás botones siguen en el DOM y con su nombre. Pasa `style` y `key` como estaban.
5. `TabBar.css`, al final (antes de la última línea `@media (min-width:900px)`):
```css
/* Encogida al bajar: queda la pestaña activa y el botón añadir se coloca a su lado. */
@media (max-width:899px) and (min-height:481px){
  .tab4{--tw:min(440px,calc(100% - 32px));width:var(--tw);left:calc((100% - var(--tw))/2);right:auto;margin:0}
  .tab4 button{transition:scale .2s,opacity .16s}
  :root.tab-min .tab4{width:64px;left:16px}
  :root.tab-min .tab4 nav{display:block}
  :root.tab-min .tab4 button{position:absolute;inset:0}
  :root.tab-min .tab4 button:not([aria-current="page"]){opacity:0;pointer-events:none}
  :root.tab-min .tab4 button span{position:absolute;opacity:0}
  :root.tab-min .tab4-lens{width:100%;translate:0 0;transition:none}
}
@media (max-width:359px) and (min-height:481px){.tab4{--tw:calc(100% - 20px)}}
@media (prefers-reduced-motion:no-preference) and (max-width:899px){.tab4{transition:width .42s var(--gl-spring),left .42s var(--gl-spring)}}
```
   En la regla existente `@media (max-width:359px){.tab4{left:10px;right:10px}…}` deja solo `.tab4 button{font-size:10.5px}`.
6. `QuickAdd.css`, al final:
```css
@media (max-width:899px) and (min-height:481px){:root.tab-min .qadd-one{translate:0 calc(64px + var(--sp-4) - 4px)}}
@media (prefers-reduced-motion:no-preference){.qadd-one{transition:translate .42s var(--gl-spring)}}
```

Casos límite: pantalla sin botón + (Menú); receta abierta (no se encoge); cambiar de pestaña siempre expande; en Ajustes no hay pestaña activa, así que `useTabMin` no debe encoger (si `value` no está en `items`, trata `min` como false también en la clase).
Comprueba con `npm --prefix prototype run check`: 581 pruebas más las nuevas.

Tu respuesta final es un mensaje de 4 líneas (no lo escribas en ningún archivo) y su última línea debe ser exactamente:
ESTADO: HECHO
