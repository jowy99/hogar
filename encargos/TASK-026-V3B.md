# TASK-026 (V3B) · Repaso del popup de añadir tarea
FILES: prototype/src/screens/NewTaskSheet.tsx prototype/src/screens/NewTaskSheet.css prototype/src/ui/Sheet/Sheet.css
E2E: modo cocina|persistencia sin red|editar una tarea|Tareas: arrastrar|plan de limpieza|#tareas
COMMIT: style(tareas): repaso del popup de añadir
PATCH: 
PRE: 

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: nueva-tarea. Archivos: solo los de FILES.

La base del popup acaba de cambiar. Captura `nueva-tarea` en `movil costa claro`, `mini oceano oscuro` y `pc bosque oscuro`, y mira cada campo: título sin etiqueta y grande, atajos Hoy/Mañana/Sábado, fecha, hora, duración (15/30/60/90), responsables y repetición. En `Sheet.css`, los `select` y los campos de fecha, hora y número deben ocupar su columna y alinearse a la izquierda, como los de texto. Todo debe verse, estar alineado a 16 px y no cortarse. Si algo no aparece, es un fallo del código, no de la herramienta: arréglalo.
