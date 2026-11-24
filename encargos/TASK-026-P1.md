# TASK-026 (P1) · Fallos claros vistos en el repaso
FILES: prototype/src/screens/MenuScreen.tsx prototype/src/ui/SegmentedControl/SegmentedControl.css prototype/src/screens/RecipeEditorSheet.css
E2E: #menu|#tareas|[Mm]enú|crear y editar|editar una receta|responsive
COMMIT: fix(ui): fecha de hoy en minúscula, selector a 320 px y campos táctiles
PATCH:
PRE:

Tres arreglos medidos en captura, nada más. No leas `REGLAS-UI.md`, sin git ni documentos.
1. `MenuScreen.tsx` línea 152: «Hoy, Martes 24» debe ser «Hoy, martes 24». El `header` pasa a `isToday ? \`Hoy, ${dayLabel(d).toLocaleLowerCase('es-ES')}\` : dayLabel(d)`.
2. `SegmentedControl.css`, al final: a 320 px con cuatro opciones, «Reparto» se sale 3 px. `@media (max-width:359px){.segctl button{padding-inline:2px;font-size:13px;letter-spacing:-.02em}}`.
3. `RecipeEditorSheet.css`: `.ing-qty` y `.ing-unit` miden menos de 44 px. En la regla `.ing-row .ing-qty,.ing-row .ing-unit` añade `min-height:44px;box-sizing:border-box`.
Comprueba con `npm --prefix prototype run capturas -- tareas mini citrico oscuro` y `npm --prefix prototype run capturas -- editar-receta movil oceano oscuro` (ábrelas): sin SOLAPADO ni TÁCTIL. Después `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 3 líneas y la última debe ser exactamente:
ESTADO: HECHO
