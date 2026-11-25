# TASK-026 (M2) · Recetas en pantallas grandes
FILES: prototype/src/screens/RecetasScreen.css prototype/src/ui/RecipeCard/RecipeCard.css
E2E: #recetas|catálogo y detalle|escritorio|responsive|receta
COMMIT: feat(recetas): catálogo con el plato en grande en pantallas anchas
PATCH:
PRE:

Solo CSS. El móvil (menos de 900 px) no cambia. No leas `REGLAS-UI.md`, sin git ni documentos.
1. `RecetasScreen.css`: la línea `@media (min-width:900px){.rlist{…300px…}}` pasa a `@media (min-width:900px){.rlist{grid-template-columns:repeat(auto-fill,minmax(228px,1fr));gap:var(--sp-4);padding-top:var(--sp-5)}}`.
2. `RecipeCard.css`, al final:
```css
/* Pantallas grandes: el plato manda. */
@media (min-width:900px){
  .rlist .rcard{display:flex;flex-direction:column-reverse;gap:0;align-items:stretch;padding:0;border:0;border-radius:24px;overflow:hidden}
  .rlist .rcard-media{place-items:center;padding:24px 0 8px}
  .rlist .rart-sm,.rlist .rcard-img{width:168px;height:168px}
  .rlist .rcard-img{border-radius:24px}
  .rlist .rcard-main{flex:1;justify-items:center;align-content:start;min-height:92px;padding:4px 18px 22px;text-align:center}
  .rlist .rcard-main::after{content:"";position:absolute;inset:0;border-radius:24px}
  .rlist .rcard-main:focus-visible{outline:0}
  .rlist .rcard-main:focus-visible::after{outline:2px solid var(--accent);outline-offset:-3px}
  .rlist .rcard:hover{box-shadow:inset 0 0 0 1.5px var(--line)}
  .rlist .rcard-t{text-wrap:balance}
  .rlist .rcard-add{z-index:1}
  .rlist .rcard[style]{padding:0}
  .rlist .rcard[style]::before{left:auto;right:16px;top:16px;width:10px;height:10px;border-radius:50%}
}
```
Capturas (ábrelas): `npm --prefix prototype run capturas -- recetas portatil costa claro` y `… recetas ancho lavanda oscuro`. Sin DESBORDE ni SOLAPADO. Después `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 3 líneas y la última debe ser exactamente:
ESTADO: HECHO
