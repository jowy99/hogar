# TASK-026 (V3) · Popup de añadir tarea

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vista(s) de captura: nueva-tarea. Archivos: `prototype/src/screens/NewTaskSheet.tsx`, `prototype/src/screens/RepeatFields.css`.

Es soso. Orden: campo de título grande (20 px, sin etiqueta visible pero con nombre accesible «Título», marcador «¿Qué hay que hacer?»); fila de atajos de día como chips (Hoy, Mañana, Sábado y el campo de fecha); hora y duración en dos columnas (duración con chips 15, 30, 60 y 90 min más el campo); «Quién» como avatares redondos con inicial y nombre debajo, el elegido con anillo `--accent` (`radiogroup`, mismos nombres); repetición plegada en un `<details className="nt-more">` con el resumen «No se repite» salvo que sea rutina. Separación de 24 px entre bloques.
