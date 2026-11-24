# TASK-026 (N3) · Barra móvil: lente que se desliza
FILES: prototype/src/ui/TabBar/TabBar.tsx prototype/src/ui/TabBar/TabBar.css
E2E: responsive|teclado|persistencia sin red|catálogo y detalle
COMMIT: feat(nav): lente deslizante en la barra móvil
PATCH:
PRE:

Objetivo: la pestaña activa se marca hoy con el fondo de su botón, que salta de una a otra. Pasa a una lente única que se desliza. Diseño cerrado: aplícalo tal cual. No leas `REGLAS-UI.md`, no abras imágenes, sin git ni documentos.
Criterios: `modern-web-guidance/physics-based-easing` (`linear()` con duración y curva de reserva; solo `translate`), `frontend-director/motion` (nada por encima de 500 ms, movimiento reducido), HIG (indicador integrado).

1. `TabBar.tsx`: calcula `const index = items.findIndex((it) => it.id === value)` y, como primer hijo de `<nav>`, añade `<span className="tab4-lens" aria-hidden="true" data-off={index < 0 || undefined} style={{ '--i': Math.max(index, 0) } as CSSProperties} />`. Importa `type CSSProperties` de `react`. No cambies botones ni nombres.
2. `TabBar.css`:
   - Añade tras `.tab4 nav{…}`:
```css
.tab4-lens{position:absolute;top:0;bottom:0;left:0;width:20%;border-radius:999px;pointer-events:none;translate:calc(var(--i)*100%) 0;background:var(--gl-lens);box-shadow:inset 0 1px 0 var(--gl-rim-b),inset 0 0 0 .5px color-mix(in srgb,var(--accent) 20%,transparent);transition:translate .42s cubic-bezier(.3,1.3,.5,1),scale .2s,opacity .2s;transition-timing-function:var(--gl-spring),ease-out,ease-out}
.tab4-lens[data-off]{opacity:0}
.tab4 nav:has(button:active) .tab4-lens{scale:1.05}
```
   - En `:root` añade `--gl-spring:linear(0,.009,.035 2.1%,.141 4.4%,.723 12.9%,.938 16.7%,1.017 19.4%,1.06 22.5%,1.066 24.5%,1.033 32%,.994 41.5%,.998 60%,1);`
   - En `.tab4 button[aria-current="page"]` quita `background` y `box-shadow`: deja `color` y `font-weight`.
   - En `prefers-reduced-motion:reduce` añade `.tab4-lens{transition:none}.tab4 nav:has(button:active) .tab4-lens{scale:1}`.

Comprueba con `npm --prefix prototype run check`. Aceptación: un solo `.tab4-lens`, sin fondo en el botón activo; en Ajustes la lente no se ve.

Tu respuesta final es un mensaje de 3 líneas (no lo escribas en ningún archivo) y su última línea debe ser exactamente:
ESTADO: HECHO
