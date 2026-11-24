# TASK-026 (G4) · Hoy sin hueco en escritorio y plato centrado
FILES: prototype/src/screens/HoyScreen.css prototype/src/screens/RecetasScreen.css
E2E: #hoy|escritorio|responsive|receta ancha
COMMIT: fix(hoy): sin huecos en escritorio y plato centrado en la receta
PATCH:
PRE:

Solo CSS, ya probado por el director. Cópialo. No leas `REGLAS-UI.md`, sin imágenes, git ni documentos.
1. `HoyScreen.css`, al final:
```css
/* Escritorio: cada columna se llena sola; el menú de la semana va bajo las comidas. */
@media (min-width:1200px){
  :root[data-skin="postal"] .td-grid{grid-template-rows:auto 1fr}
  :root[data-skin="postal"] .td-tasks{grid-column:2;grid-row:1/3}
  :root[data-skin="postal"] .td-buy{grid-column:3;grid-row:1}
  :root[data-skin="postal"] .td-week{grid-column:1;grid-row:2}
  :root[data-skin="postal"] .td-next{grid-column:3;grid-row:2}
  :root[data-skin="mosaico"] .td-grid{grid-template-rows:auto auto auto 1fr}
  :root[data-skin="mosaico"] .td-cena{grid-column:1;grid-row:1/3}
  :root[data-skin="mosaico"] .td-comida{grid-column:1;grid-row:3}
  :root[data-skin="mosaico"] .td-tasks{grid-column:2;grid-row:1/5}
  :root[data-skin="mosaico"] .td-buy{grid-column:3;grid-row:1}
  :root[data-skin="mosaico"] .td-week{grid-column:1;grid-row:4}
  :root[data-skin="mosaico"] .td-next{grid-column:3;grid-row:2/5}
}
```
2. `RecetasScreen.css`, dentro de `@media(min-width:768px)`: `.rhero .rart-lg{height:100%;aspect-ratio:auto}`.
Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 2 líneas y la última debe ser exactamente:
ESTADO: HECHO
