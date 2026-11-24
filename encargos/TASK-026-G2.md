# TASK-026 (G2) · Hoy en pantallas grandes
FILES: prototype/src/screens/HoyScreen.css
E2E: #hoy|escritorio|responsive
COMMIT: feat(hoy): dos y tres columnas según el espacio, sin huecos
PATCH:
PRE:

Boceto aprobado. Solo CSS, copiado tal cual. No leas `REGLAS-UI.md`, sin git ni documentos. El móvil no cambia.
1. Bloque «Postal»: su `@media (min-width:900px)` pasa a `@media (min-width:1200px)` con el mismo contenido, y delante: `@media (min-width:900px) and (max-width:1199px){:root[data-skin="postal"] .td-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:var(--sp-5);align-items:start}:root[data-skin="postal"] .td-rest{display:contents}:root[data-skin="postal"] .td-meals{grid-column:1/-1}:root[data-skin="postal"] .td-week{grid-column:1/-1}}`.
2. Bloque «Mosaico»: su `@media (min-width:900px)` se sustituye entero por:
```css
@media (min-width:900px){
  :root[data-skin="mosaico"] .td-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--sp-5);align-items:start;margin-top:var(--sp-5)}
  :root[data-skin="mosaico"] :is(.td-meals,.td-rest){display:contents}
  :root[data-skin="mosaico"] .td-grid .gsec:not(.gsec + .gsec){margin-top:0}
  :root[data-skin="mosaico"] .td-cena{grid-column:1;min-height:300px}
  :root[data-skin="mosaico"] .td-comida{grid-column:2;min-height:300px}
  :root[data-skin="mosaico"] .td-cena .td-meal-b .td-name{font-size:36px}
  :root[data-skin="mosaico"] .td-comida .td-dish{width:200px;right:-30px;bottom:-44px}
  :root[data-skin="mosaico"] .td-week{grid-column:1/-1}
}
@media (min-width:1200px){
  :root[data-skin="mosaico"] .td-grid{grid-template-columns:minmax(0,1.35fr) minmax(0,1fr) minmax(0,.9fr)}
  :root[data-skin="mosaico"] .td-cena{grid-column:1;grid-row:1;min-height:340px}
  :root[data-skin="mosaico"] .td-comida{grid-column:1;grid-row:2;min-height:180px}
  :root[data-skin="mosaico"] .td-cena .td-meal-b .td-name{font-size:42px}
  :root[data-skin="mosaico"] .td-cena .td-dish{width:min(360px,72%);right:-40px;bottom:-60px}
  :root[data-skin="mosaico"] .td-tasks{grid-column:2;grid-row:1/3}
  :root[data-skin="mosaico"] .td-buy{grid-column:3;grid-row:1/3}
  :root[data-skin="mosaico"] .td-week{grid-column:1/3}
}
```
Capturas (ábrelas): `npm --prefix prototype run capturas -- hoy portatil citrico claro` y `npm --prefix prototype run capturas -- hoy ancho costa oscuro`. Sin DESBORDE ni SOLAPADO. Después `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 3 líneas y la última debe ser exactamente:
ESTADO: HECHO
