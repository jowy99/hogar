# TASK-026 (H1) · Hojas: un solo margen, selectores y casillas de verdad
FILES: prototype/src/ui/Sheet/Sheet.css prototype/src/screens/RecipeEditorSheet.css prototype/src/screens/TemplateSheet.css prototype/src/screens/CompraScreen.css
E2E: crear y editar|editar una|modo cocina|menú automático|persistencia sin red|[Cc]ompra|perfil|teclado
COMMIT: fix(hojas): un solo margen, selectores con flecha propia y casillas tipo interruptor
PATCH:
PRE:

Sustituye a E4. Problemas vistos por el usuario: el botón, los campos y el título empiezan en tres sitios; el selector tiene la flecha pegada al borde y el texto a la derecha; las casillas salen debajo de su texto. Copia tal cual. No leas `REGLAS-UI.md`, sin git ni documentos. Criterios: `ui-spacing` (un eje: 16 px), `frontend-director` (controles reconocibles, 44 px, foco).
1. `Sheet.css`:
   - `.sheet-h`: `gap:0` pasa a `gap:var(--sp-3)`.
   - `.sheet-btn`: `width:calc(100% - 32px)` pasa a `width:100%` y quita su margen lateral si lo tiene.
   - Sustituye las reglas `.frow select{max-width:65%…}`, `.frow select,.frow input[type="time"]…{…}`, `.frow input[type="number"]{width:6em}`, `.frow input[type="checkbox"]{…}` y `.frow input:is([inputmode…]){text-align:right}` por:
```css
/* Dentro de una hoja los campos van al mismo margen que el título. */
.sheet .group .frow{padding:0}
.frow select,.frow input:is([type="time"],[type="date"],[type="number"]){width:100%;max-width:100%;min-width:0;text-align:left;box-sizing:border-box}
.frow select{appearance:none;-webkit-appearance:none;padding-right:48px;text-overflow:ellipsis}
.frow:has(> select){position:relative}
.frow:has(> select)::after{content:"";position:absolute;right:20px;bottom:24px;width:8px;height:8px;border:solid var(--muted);border-width:0 2px 2px 0;rotate:45deg;pointer-events:none}
/* Casilla como interruptor, a la derecha de su texto. */
.frow:has(> input[type="checkbox"]){flex-direction:row;align-items:center;justify-content:space-between;gap:var(--sp-4);min-height:52px}
.group > .frow:has(> input[type="checkbox"]){padding-inline:16px}
.sheet .group > .frow:has(> input[type="checkbox"]){padding-inline:0}
.frow:has(> input[type="checkbox"]) > span{font-size:17px;color:var(--fg)}
.frow > input[type="checkbox"]{appearance:none;-webkit-appearance:none;position:relative;flex:none;width:52px;height:32px;margin:0;border-radius:999px;background:var(--control);cursor:pointer;transition:background-color .2s}
.frow > input[type="checkbox"]::after{content:"";position:absolute;top:3px;left:3px;width:26px;height:26px;border-radius:50%;background:var(--surface);box-shadow:0 1px 3px rgb(0 0 0/.3);transition:translate .2s cubic-bezier(.32,.72,0,1)}
.frow > input[type="checkbox"]:checked{background:var(--accent)}
.frow > input[type="checkbox"]:checked::after{translate:20px 0;background:var(--accent-fg)}
.frow > input[type="checkbox"]:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
@media (prefers-reduced-motion:reduce){.frow > input[type="checkbox"],.frow > input[type="checkbox"]::after{transition:none}}
@media (forced-colors:active){.frow > input[type="checkbox"]{border:1px solid ButtonText}.frow > input[type="checkbox"]::after{background:ButtonText}}
```
2. `RecipeEditorSheet.css`: en `.ing-row .ing-qty,.ing-row .ing-unit`, `background:var(--fill);border-radius:8px` pasa a `background:var(--surface);border:1.5px solid var(--control);border-radius:var(--radius-sm)`, con `min-height:48px`.
3. `TemplateSheet.css`: el botón «Guardar esta semana» ocupa todo el ancho (`width:100%`), 52 px de alto mínimo y sin borde (busca su clase con grep en `TemplateSheet.tsx`; no toques el TSX).
4. `CompraScreen.css`: en `.ni-added`, `margin:var(--sp-3) var(--sp-8) 0` pasa a `margin:var(--sp-3) var(--sp-4) 0`.
Capturas (ábrelas): `npm --prefix prototype run capturas -- editar-receta movil costa claro` y `npm --prefix prototype run capturas -- nueva-tarea mini azafran claro`. Sin DESBORDE, SOLAPADO ni TÁCTIL nuevos. Después `npm --prefix prototype run check`.
PISTA DEL DIRECTOR (causa de los 2 fallos de `perfil.spec.ts`): `PerfilScreen.css` tiene `.perfil-switch .frow input[type="checkbox"]{inline-size:auto;min-block-size:28px;…}`, que gana por especificidad y deja el interruptor sin ancho (por eso no se puede desmarcar). `PerfilScreen.css` NO está en tu lista: si lo tocas, se descarta. Arréglalo en `Sheet.css`: en las cinco reglas que empiezan por `.frow > input[type="checkbox"]`, escribe `.frow.frow.frow > input[type="checkbox"]`, y en la primera añade `inline-size:52px;min-block-size:0;block-size:32px`.

Tu respuesta final es un mensaje de 4 líneas y la última debe ser exactamente:
ESTADO: HECHO
