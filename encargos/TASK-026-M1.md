# TASK-026 (M1) · Menú en pantallas grandes
FILES: prototype/src/screens/WeekGrid.tsx prototype/src/screens/WeekGrid.css prototype/src/screens/MenuScreen.tsx
E2E: #menu|[Mm]enú|escritorio|responsive|arrastr|mover
COMMIT: feat(menu): semana con platos, alineada y legible en pantallas grandes
PATCH:
PRE:

Cópialo. El móvil (menos de 900 px) no cambia. No leas `REGLAS-UI.md`, sin git ni documentos. No cambies lógica ni nombres accesibles.
1. `WeekGrid.tsx`: propiedad nueva `dishOf: (meal: Meal) => DishKind` (`import type { DishKind } from '../core/dishKind'`, `import { Icon, Plate } from '../ui'`). En la casilla vacía, el contenido `+ {label}` pasa a `<small>{label}</small><i aria-hidden="true"><Icon name="plus" /></i><b>Elegir</b>`. En la llena, `<small>` y, justo después, `<span className="wslot-pic" aria-hidden="true"><Plate kind={dishOf(meal)} /></span>`; el resto del contenido (`b`, `wslot-sum`, avisos) va dentro de `<span className="wslot-t">…</span>`.
2. `MenuScreen.tsx`: `import { dishKind } from '../core/dishKind'` y en `<WeekGrid>`: `dishOf={(meal) => dishKind(s.recipes.find((r) => r.id === meal.recipeId) ?? { name: meal.title, ingredients: [] })}`.
3. `WeekGrid.css`, entero:
```css
/* Menú en pantallas grandes. 900-1279 px: una fila por día. Desde 1280 px: siete columnas con comidas y cenas alineadas. */
.wgrid{display:none}
@media (min-width:900px){
  .menu-list{display:none}
  .wgrid{display:grid;gap:var(--sp-3);margin-top:var(--sp-5)}
}
.wday{display:grid;grid-template-columns:72px repeat(2,minmax(0,1fr));gap:var(--sp-3);min-width:0}
.wday-h{margin:0;align-self:center;display:grid;font:600 15px/1.2 var(--text);color:var(--muted)}
.wday-h b{font:750 26px/1.1 var(--display);letter-spacing:-.02em;color:var(--fg)}
.wday.today .wday-h,.wday.today .wday-h b{color:var(--accent)}
.wslot{position:relative;display:grid;grid-template-columns:64px minmax(0,1fr);grid-template-rows:auto 1fr;column-gap:var(--sp-3);align-items:center;min-width:0;min-height:96px;padding:var(--sp-3) var(--sp-4) var(--sp-3) var(--sp-3);border:0;border-radius:24px;background:var(--surface);color:var(--fg);text-align:left}
.wslot:hover{box-shadow:inset 0 0 0 1.5px var(--line)}
.wslot:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.wday.today .wslot:not(.empty){box-shadow:inset 0 0 0 2px var(--accent)}
.wslot small{grid-column:2;font:600 13px/1.3 var(--text);color:var(--muted)}
.wslot-pic{grid-column:1;grid-row:1/3;width:64px;height:64px}
.wslot-t{grid-column:2;display:grid;gap:2px;align-self:start;min-width:0}
.wslot b{font:650 16px/1.25 var(--text);overflow-wrap:anywhere;text-wrap:balance}
.wslot-sum,.wslot .issue{font-size:13px;line-height:1.35;color:var(--muted)}
.wslot .issue{margin:0}
.wslot .issue-allergen{color:var(--danger)}
.wslot .issue-review{color:var(--fg)}
.wslot.empty{background:none;color:var(--accent);box-shadow:inset 0 0 0 1.5px var(--line)}
.wslot.empty:hover{box-shadow:inset 0 0 0 1.5px var(--accent)}
.wslot.empty b{color:inherit}
.wslot.empty i{grid-column:1;grid-row:1/3;justify-self:center;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--tint-bg)}
.wslot.empty i svg{width:18px;height:18px;stroke-width:2.4}
/* Color de la receta, si lo tiene. */
.wslot[style*="--rc"]:not(.empty)::before{content:"";position:absolute;right:14px;top:14px;width:10px;height:10px;border-radius:50%;background:var(--rc,transparent)}
@media (min-width:1280px){
  .wgrid{grid-template-columns:repeat(7,minmax(0,1fr));grid-template-rows:auto auto auto;gap:0 var(--sp-3)}
  .wday{grid-row:span 3;grid-template-columns:minmax(0,1fr);grid-template-rows:subgrid;gap:var(--sp-3)}
  .wday-h{display:flex;align-items:baseline;gap:6px}
  .wday-h b{font-size:22px}
  .wslot{grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto 1fr;justify-items:center;align-items:start;row-gap:6px;min-height:212px;padding:14px 10px 16px;text-align:center}
  .wslot small{grid-column:1;justify-self:start;padding-left:4px}
  .wslot-pic{grid-row:auto;width:min(104px,86%);height:auto;aspect-ratio:1}
  .wslot-t{grid-column:1;justify-items:center}
  .wslot.empty i{grid-row:auto;align-self:center;margin-top:var(--sp-5)}
  .wslot.empty b{align-self:end}
}
```
Capturas (ábrelas): `npm --prefix prototype run capturas -- menu portatil costa claro`, `… menu ancho oceano oscuro`, `… menu pc citrico claro`. Sin DESBORDE ni SOLAPADO. Después `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 3 líneas y la última debe ser exactamente:
ESTADO: HECHO
