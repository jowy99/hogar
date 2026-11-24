# TASK-026 (H1B) · Hojas: remates
FILES: prototype/src/ui/Sheet/Sheet.css prototype/src/screens/RecipeEditorSheet.css prototype/src/screens/NewTaskSheet.css prototype/src/screens/PerfilScreen.css
E2E: crear y editar|editar una|perfil|persistencia sin red|teclado
COMMIT: fix(hojas): etiquetas sin recortar y colores de receta en su eje
PATCH:
PRE:

Visto en captura. Solo estos cambios. No leas `REGLAS-UI.md`, sin git ni documentos.
1. `Sheet.css`: la etiqueta «Nombre» sale recortada por la esquina redonda del grupo. En la regla `.sheet .group{…}` añade `border-radius:0;overflow:visible`.
2. `PerfilScreen.css`: borra las dos reglas `.perfil-switch .frow input[type="checkbox"]…` (ya las da la hoja). En `Sheet.css` cambia entonces `.frow.frow.frow >` por `.frow >` en todas sus reglas y quita `inline-size`, `min-block-size` y `block-size` de la primera.
3. `RecipeEditorSheet.css`: `.rc-pick` pasa a `border:0;margin:var(--sp-2) 0 0;padding:0;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));justify-items:center;gap:0;min-width:0`, y `.rc-pick legend` añade `justify-self:start`. Si cada color tiene un ancho fijo mayor de 41 px, ponle `max-width:100%`.
4. `RecipeEditorSheet.css`: el selector de unidad lleva su flecha propia: `.ing-row .ing-unit{appearance:none;-webkit-appearance:none;padding-right:30px;background-image:linear-gradient(45deg,transparent 50%,var(--muted) 50%),linear-gradient(-45deg,transparent 50%,var(--muted) 50%);background-size:6px 6px;background-position:right 17px center,right 11px center;background-repeat:no-repeat}`.
5. `NewTaskSheet.css`: en `.nt-title-input:focus-visible`, `outline-offset:4px` pasa a `outline-offset:-2px` (sobresalía de los demás campos).
Captura final (ábrela): `npm --prefix prototype run capturas -- editar-receta mini costa claro`. Sin RECORTADO, DESBORDE ni TÁCTIL. Después `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 3 líneas y la última debe ser exactamente:
ESTADO: HECHO
