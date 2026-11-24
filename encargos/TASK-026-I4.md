# TASK-026 (I4) · Pedir: remates
FILES: prototype/src/ui/Sheet/Sheet.css prototype/src/screens/Ask.tsx prototype/src/screens/Ask.css prototype/src/themes/estilos.css
E2E: pedir|crear y editar|menú automático|#menu|#recetas|teclado
COMMIT: fix(pedir): títulos enteros a 320 px y selector junto al título
PATCH:
PRE:

Visto en captura. Solo esto. No leas `REGLAS-UI.md`, sin imágenes, git ni documentos.
1. `Sheet.css`, `.sheet-h h3`: `white-space:nowrap;overflow:hidden;text-overflow:ellipsis` pasa a `white-space:normal;overflow-wrap:anywhere;text-wrap:balance;line-height:1.2`.
2. `Ask.tsx`: `rows={items ? 2 : 3}` pasa a `rows={3}`; en `detail`, las dos apariciones de `dayLabel(p.date)` pasan a `dayLabel(p.date).toLocaleLowerCase('es-ES')`.
3. `Ask.css`: en `.ask-in textarea` añade `field-sizing:content;min-height:3lh;max-height:8lh`.
4. `estilos.css`, en el `@media (max-width:899px)`: el selector Semana / Recetas va justo bajo el título y los botones después: `.content:has(> .mr-switch){display:flex;flex-direction:column}`, `.content:has(> .mr-switch) > .large{display:contents}`, `.content:has(> .mr-switch) > .large > .large-text{order:1;padding:0 var(--gutter)}`, `.content:has(> .mr-switch) > .mr-switch{order:2}`, `.content:has(> .mr-switch) > .large > .large-acts{order:3;margin:0 var(--gutter) var(--sp-2)}`, `.content:has(> .mr-switch) > :not(.ios-top,.large,.mr-switch){order:4}`.
Comprueba con `npm --prefix prototype run capturas -- menu movil costa claro` (sin DESBORDE) y `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 3 líneas y la última debe ser exactamente:
ESTADO: HECHO
