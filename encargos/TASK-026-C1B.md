# TASK-026 (C1B) · Compra: alinear el aviso de añadidos
FILES: prototype/src/screens/CompraScreen.css
E2E: [Cc]ompra
COMMIT: fix(compra): aviso de añadidos alineado con los campos
PATCH:
PRE:

Visto en captura: «3 añadidos: …» empieza pegado al borde izquierdo de la pantalla y los campos empiezan a 32 px (`ui-spacing`: mismo eje). Único cambio: en `.ni-added`, `margin:var(--sp-3) 0 0` pasa a `margin:var(--sp-3) var(--sp-8) 0`; y el comentario de encima pasa a `/* Artículos añadidos sin cerrar la hoja */`. Sin git, documentos ni imágenes. Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 2 líneas y la última debe ser exactamente:
ESTADO: HECHO
