# TASK-026 (F1B) · Base de los popups, repaso completo
FILES: prototype/src/ui/Sheet/Sheet.tsx prototype/src/ui/Sheet/Sheet.css prototype/src/screens/TemplateSheet.css prototype/src/screens/TemplateSheet.tsx prototype/src/screens/AutoMenuSheet.tsx prototype/src/screens/NewTaskSheet.tsx prototype/src/screens/NewTaskSheet.css
E2E: crear y editar|modo cocina|persistencia sin red|editar una|plan de limpieza|menú automático|comidas completas|Tareas: arrastrar
COMMIT: fix(popups): repaso de la base, plantillas y proponer semana
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: nueva-tarea, editar-receta, plantillas, proponer. Archivos: solo los de FILES.

Ya está hecho y funciona: NO empieces de cero. Compara cada frase de «Cómo debe quedar» con las capturas y el código, y haz SOLO lo que falte o se vea mal. En tu resumen escribe una línea por frase: cumple / corregido.

En Plantillas hay dos botones iguales «Guardar esta semana»: con la lista vacía, deja solo el de arriba (a todo el ancho, 52 px) y el estado vacío sin botón. Fallos que quedan en `nueva-tarea movil costa claro`: la barra de navegación asoma bajo el pie (quita el `max-height:92dvh` de móvil o ancla la hoja al borde inferior); el texto del título toca su borde (16 px de relleno); «Hora» pegada al campo de fecha (20 px); el campo Hora es gris (debe ser `--surface`, como la fecha); falta un chip «Otra» para otra duración. El pie NO lleva `position:fixed` ni `sticky`: tapa botones y rompe la E2E de recetas.

Cómo debe quedar (base):
Problema: cabecera pobre (dos textos y un título pequeño) y campos como filas grises. Cambios solo en el componente base: (a) cabecera con el título grande a la izquierda (22 px, `--display`) y un botón redondo de cerrar de 44 px a la derecha (icono `close`, nombre accesible «Cancelar»); (b) el botón de confirmar pasa a un pie fijo dentro de la hoja, a todo el ancho, 52 px, relleno `--accent`, con fondo `--bg`, borde superior `--line` y relleno inferior con `env(safe-area-inset-bottom)`; conserva su nombre accesible actual; (c) `FormRow`: etiqueta de 14 px en `--muted` encima y el control debajo a todo el ancho, 52 px de alto, fondo `--surface`, borde 1.5 px `--control`, radio `--radius-sm`; casillas (`checkbox`) siguen en línea; dentro de `.sheet`, `.group` que contiene `.frow` pierde fondo, sombra y separadores y usa `display:grid;gap:16px`; (d) en móvil la hoja ocupa solo lo que necesita su contenido (máximo 92dvh) en vez de toda la altura.

Cómo debe quedar (plantillas y proponer; las filas de proponer llevan casilla, no botón «Añadir»):
Son listas grises sin jerarquía. Plantillas: cada plantilla, una tarjeta con su nombre en negrita, «N comidas» en `--muted`, una fila con hasta 5 `<Plate>` de 40 px de sus platos y un botón «Aplicar»; borrar en un botón de icono. Arriba, una tarjeta destacada para guardar la semana actual. Sin plantillas: estado vacío con un `<Plate kind="otro">` de 96 px, una frase y el botón de guardar. Proponer: cada día, una fila con el día a la izquierda (56 px), el `<Plate>` de 44 px, el plato en negrita y el motivo en `--muted`; cambiar u omitir como botones de 44 px. No cambies la lógica ni los textos de los botones.
