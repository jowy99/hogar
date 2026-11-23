# TASK-026 (V3C) · Popup de añadir tarea: segunda vuelta
FILES: prototype/src/screens/NewTaskSheet.tsx prototype/src/screens/NewTaskSheet.css prototype/src/ui/Sheet/Sheet.css prototype/src/screens/HoyScreen.css
E2E: modo cocina|persistencia sin red|editar una tarea|Tareas: arrastrar|plan de limpieza|#tareas|#hoy
COMMIT: fix(tareas): popup de añadir alineado y sin recortes
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: nueva-tarea. Archivos: solo los de FILES.

Fallos vistos en `nueva-tarea movil costa claro` (ábrela primero):
1. La fila de duración se corta: el chip «90» sale de la pantalla. Hora y Duración, una debajo de otra; los chips caben (4 en rejilla de columnas iguales, `min-width:0`).
2. La duración aparece dos veces (chip 30 y campo 30): el campo solo se ve con un chip «Otra», y conserva su nombre accesible.
3. El campo Hora mide más del doble que los demás: todos miden 52 px.
4. Los chips Hoy/Mañana/Sábado empiezan más a la derecha que los campos: todo alineado a 16 px.
5. «Hora» y «Duración» pegadas al campo de fecha: 20 px entre grupos, 8 entre etiqueta y campo. «¿Qué hay que hacer?» toca su borde: 16 px de relleno.
6. Fecha y hora sobre gris: mismo fondo `--surface` que el título.
7. El pie «Guardar» deja ver la barra de navegación por debajo: la hoja llega hasta abajo y la tapa.
8. En `HoyScreen.css` hay `.sheet .group{overflow:hidden}` y `.sheet .frow{overflow:hidden}` puestos para ocultar un desborde: bórralos y corrige el desborde en `Sheet.css` (`box-sizing:border-box`, `min-width:0`, `max-width:100%`; nunca `width:100%`).
