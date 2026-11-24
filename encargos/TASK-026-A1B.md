# TASK-026 (A1B) · Compra: esquinas y selección
FILES: prototype/src/screens/CompraScreen.css
E2E: [Cc]ompra
COMMIT: fix(compra): esquinas del aviso y estado de Pasillos
PATCH:
PRE:

Visto en captura: el aviso «Según el menú» perdió las esquinas redondas y «Pasillos» activado no cambia de color. Solo esto, en `CompraScreen.css`, sin git ni documentos ni imágenes: en `.plan-notice` añade `border-radius:var(--radius)`; y la regla `.toggle-aisle.on` debe quedar `background:var(--tint-bg);color:var(--accent)`. Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 2 líneas y la última debe ser exactamente:
ESTADO: HECHO
