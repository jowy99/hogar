# TASK-026 (G5) · Margen de la receta en tableta
FILES: prototype/src/screens/RecetasScreen.css
E2E: receta ancha|catálogo y detalle
COMMIT: fix(recetas): margen lateral en tableta vertical
PATCH:
PRE:

Solo esto. No leas `REGLAS-UI.md`, sin imágenes, git ni documentos. `RecetasScreen.css`, justo después del cierre de `@media(min-width:768px)`: `@media (min-width:768px) and (max-width:899px){.rdetail{padding-inline:var(--gutter)}}`.
Comprueba con `npm --prefix prototype run check`. Tu respuesta final es un mensaje de 2 líneas y la última debe ser exactamente:
ESTADO: HECHO
