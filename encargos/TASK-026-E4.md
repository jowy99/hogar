# TASK-026 (E4) · Popups: márgenes iguales y editar receta
FILES: prototype/src/ui/Sheet/Sheet.css prototype/src/screens/RecipeEditorSheet.css prototype/src/screens/TemplateSheet.css
E2E: crear y editar|editar una|modo cocina|menú automático|persistencia sin red
COMMIT: fix(popups): márgenes iguales y campos de receta cómodos
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md`. El diseño está decidido: aplícalo tal cual, no lo interpretes ni amplíes. Archivos: solo los de FILES. No cambies lógica ni nombres accesibles. Máximo 15 minutos y 3 imágenes. Capturas al final: `editar-receta movil lavanda claro`, `nueva-tarea movil lavanda claro`, `plantillas movil lavanda claro`. Sin SOLAPADO, APRETADO, RECORTADO, DESBORDE ni TÁCTIL. Termina con `ESTADO: HECHO`.

1. Pie: `.sheet-btn{width:100%}`; con el relleno de 16 px del pie queda alineado con los campos.
2. Editar receta: los campos van a 16 px del borde, como el título (ahora llevan el doble). Pon `--gutter:0px` en el `.group` de la hoja o quita el relleno duplicado de `.frow`, sin cambiar `nueva-tarea`.
3. Números y selectores alineados a la izquierda (`text-align:left`), como el nombre.
4. Cantidad y unidad de cada ingrediente (`.ing-qty`, `.ing-unit`): 48 px de alto, fondo `--surface`, borde 1.5px `--control`, radio `--radius-sm`.
5. Plantillas: «Guardar esta semana» a todo el ancho, 52 px, sin borde, a 12 px del campo.
