# TASK-026 (Q2) · Remates de Menú grande y saludo a 320 px
FILES: prototype/src/screens/WeekGrid.tsx prototype/src/screens/WeekGrid.css prototype/src/themes/estilos.css
E2E: #menu|[Mm]enú|escritorio|responsive|#hoy
COMMIT: fix(menu): casillas vacías alineadas y saludo en una línea a 320 px
PATCH:
PRE:

Visto en captura. Solo esto. No leas `REGLAS-UI.md`, sin imágenes, git ni documentos.
1. La clase `empty` choca con `.empty` de `GroupedSection.css`. En `WeekGrid.tsx`, `"wslot empty"` pasa a `"wslot free"`; en `WeekGrid.css`, todos los `.empty` pasan a `.free`.
2. `WeekGrid.css`, dentro de `@media (min-width:1280px)`: `.wslot` con `min-height:196px;padding:12px 8px 12px` y `row-gap:4px`; `.wslot-pic` con `width:min(84px,80%)`. Añade `.wslot-t{gap:1px}`.
3. `estilos.css`, justo después de la regla `.td-title{…}`: `@media (max-width:359px){.td-title{font-size:1.9rem}}`.
Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 2 líneas y la última debe ser exactamente:
ESTADO: HECHO
