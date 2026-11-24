# TASK-026 (N5) · Barra móvil: receta, horizontal e icono activo
FILES: prototype/src/ui/TabBar/TabBar.css prototype/src/ui/QuickAdd/QuickAdd.css prototype/src/screens/RecetasScreen.css
E2E: responsive|teclado|catálogo y detalle|modo cocina|crear y editar
COMMIT: fix(nav): receta, horizontal e icono activo
PATCH:
PRE:

Arreglos medidos en captura. Cópialos tal cual. No leas `REGLAS-UI.md`, sin git ni documentos. Criterios: `ui-spacing` (contenido reserva las barras; nada tapa texto), HIG (icono relleno en la pestaña activa; el accesorio no pisa contenido).
1. `TabBar.css`: en `.tab4 button[aria-current="page"] svg` añade `fill:color-mix(in srgb,currentColor 24%,transparent)`.
2. `TabBar.css`, consulta horizontal (`max-height:480px`): `.tab4{height:48px;padding:2px;max-width:560px}` pasa a `.tab4{height:48px;padding:2px;max-width:min(560px,calc(100% - 160px))}`.
3. `QuickAdd.css`, al final: `@media (max-height:480px) and (max-width:899px){.qadd-one{bottom:var(--tab-gap)}.qadd-one .qadd-full{width:48px;height:48px}}`.
4. `RecetasScreen.css`, en `@media(max-width:767px)`: añade `body:has(.rdetail) .content{padding-bottom:calc(var(--tab-h) + var(--sp-3))}`. Motivo: al final de la receta, «Cocinar» queda a 48 px de la barra y durante el desplazamiento a 12 px.
5. `RecetasScreen.css`, `.radd-photo`: el icono de cámara no tiene tamaño y recorta el texto «Añadir foto». Añade debajo `.radd-photo .kic-inline{width:22px;height:22px}` y `.radd-photo span{display:inline-flex;align-items:center;gap:var(--sp-2)}`.
Captura final (ábrela): `npm --prefix prototype run capturas -- receta movil costa claro`. Después `npm --prefix prototype run check`.
Aceptación: «Cocinar» a 12 px de la barra; sin DESBORDE ni TÁCTIL nuevos.
Tu respuesta final es un mensaje de 3 líneas y la última debe ser exactamente:
ESTADO: HECHO
