# TASK-026 (A4) · Aire: tres remates
FILES: prototype/src/screens/LookPicker.css prototype/src/ui/Sheet/Sheet.css prototype/src/ui/HeaderButton/HeaderButton.css
E2E: aspecto|#ajustes|menú automático|editar una|[Cc]ompra|teclado
COMMIT: fix(aspecto): muestras de tema, listas de hojas y botón secundario en escritorio
PATCH:
PRE:

Visto en captura. Solo esto, copiado tal cual. No leas `REGLAS-UI.md`, sin git ni documentos ni imágenes.
1. `LookPicker.css`: en escritorio las tres muestras de «Con paisaje» se estiran. En `.lookp` añade `align-items:start`.
2. `Sheet.css`: las listas dentro de una hoja perdieron las esquinas («Sin propuesta»). En `.sheet .group{…}` quita `border-radius:0;overflow:visible` y añade debajo `.sheet .group:has(.frow){border-radius:0;overflow:visible}` (si esa regla ya existe con `display:grid`, añádelo ahí).
3. `HeaderButton.css`, `@media (min-width:900px)`, regla `.hbtn:not(.back)`: `color:var(--fg);box-shadow:inset 0 0 0 1.5px var(--line)` pasa a `color:var(--accent);background:var(--surface);box-shadow:none`. La regla de `.strong` no cambia.
Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 3 líneas y la última debe ser exactamente:
ESTADO: HECHO
