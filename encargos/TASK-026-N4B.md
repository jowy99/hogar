# TASK-026 (N4B) · Barra que se encoge: correcciones
FILES: prototype/src/core/tabScroll.test.ts prototype/src/ui/TabBar/useTabMin.ts prototype/src/ui/TabBar/TabBar.tsx prototype/src/ui/TabBar/TabBar.css prototype/src/ui/QuickAdd/QuickAdd.css
E2E: responsive|teclado|offline|catálogo y detalle|modo cocina|[Cc]ompra|Tareas: arrastrar
COMMIT: fix(nav): encoger la barra sin amontonar iconos ni en la receta
PATCH:
PRE:

Arreglos con causa exacta. No leas `REGLAS-UI.md`, no abras imágenes, sin git ni documentos. Si una prueba falla, corrige el código, nunca la aserción. No cambies `core/tabScroll.ts`.

1. `useTabMin.ts`: las condiciones (`matchMedia` y `.rdetail`) se miran una vez al montar, así que la receta se encoge y girar el móvil no se nota; y cada evento `scroll` pide un fotograma. Sustituye el archivo entero por:
```ts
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
```
2. `TabBar.tsx`: quita la propiedad `resetKey` (nadie la pide) y usa `useTabMin(value, index >= 0)`.
3. `tabScroll.test.ts`: el caso del rebote no rebota. Debe ser: desde `s(380, 40, true)`, `nextTabScroll(prev, 430, 400)` da `y` 400 y `min` true; después `nextTabScroll(eso, 400, 400)` sigue con `min` true. Y el caso de `maxY` 200 parte de `s(100)` y baja a 150 con `maxY` 200.
4. `TabBar.css`, bloque «Encogida al bajar» (los iconos se centran todos en el mismo punto y el muelle rebasa el ancho): sustituye las seis reglas `:root.tab-min …` por:
```css
  :root.tab-min .tab4{width:64px;left:16px}
  :root.tab-min .tab4 nav{display:block}
  :root.tab-min .tab4 button{position:absolute;top:0;bottom:0;left:0;width:56px}
  :root.tab-min .tab4 button:not([aria-current="page"]){opacity:0;pointer-events:none;transition:none}
  :root.tab-min .tab4 button span{position:absolute;opacity:0}
  :root.tab-min .tab4-lens{width:56px;translate:0 0;transition:none}
  :root.tab-min .shell::after{opacity:.4}
```
   y la regla de transición de `.tab4` pasa a `width .38s cubic-bezier(.32,.72,0,1),left .38s cubic-bezier(.32,.72,0,1)`. Añade `.shell::after{transition:opacity .25s}` dentro de esa misma consulta.
5. `QuickAdd.css`: la transición de `.qadd-one` pasa a `translate .38s cubic-bezier(.32,.72,0,1)`.

Comprueba con `npm --prefix prototype run check`: 588 pruebas.
Tu respuesta final es un mensaje de 4 líneas (no lo escribas en ningún archivo) y su última línea debe ser exactamente:
ESTADO: HECHO
