# TASK-026 (N1) · Una sola medida para la altura de la barra móvil
FILES: prototype/src/ui/TabBar/TabBar.css prototype/src/ui/QuickAdd/QuickAdd.css prototype/src/screens/RecetasScreen.css prototype/src/App.css prototype/src/themes/estilos.css
E2E: responsive|teclado|modo cocina|persistencia sin red|crear y editar|catálogo y detalle
COMMIT: refactor(nav): altura de la barra móvil en un solo token
PATCH:
PRE:

Objetivo: la altura de la barra inferior está escrita a mano en cinco archivos (66, 82, 84, 112 y 150 px). Pasa a un token. **El aspecto no debe cambiar** (margen de 3 px). Criterio de `ui-spacing`: un solo propietario por distancia; el final del contenido reserva la barra más 16 px como mínimo. No leas `REGLAS-UI.md` ni abras imágenes.

Pasos, exactos:
1. `TabBar.css`, primera línea tras el comentario: `:root{--tab-h:calc(67px + env(safe-area-inset-bottom,0px))}` y, al final del archivo, `@media (min-width:900px){:root{--tab-h:0px}}`.
2. `QuickAdd.css`: en `.qadd-one`, `bottom:calc(82px + env(safe-area-inset-bottom,0px))` pasa a `bottom:calc(var(--tab-h) + var(--sp-4))`. En `.content:has(.qadd-one)`, el relleno pasa a `padding-bottom:calc(var(--tab-h) + 84px)`.
3. `RecetasScreen.css`, `@media(max-width:767px)`: en `.bactions`, `bottom:calc(66px + env(safe-area-inset-bottom,0px))` pasa a `bottom:var(--tab-h)`.
4. `App.css`, en `@media (max-width:899px)`: `.content{padding-bottom:calc(84px + env(safe-area-inset-bottom,0px))}` pasa a `calc(var(--tab-h) + var(--sp-4))`.
5. `estilos.css` línea 43: `.content{padding-bottom:calc(112px + env(safe-area-inset-bottom,0px))}` pasa a `calc(var(--tab-h) + var(--sp-12))`.

Restricciones: nada más cambia en esos archivos. Sin git. No toques `.sheet-footer` ni `BottomActions.css`.
Comprueba con `npm --prefix prototype run check`. Aceptación: `grep` de `66px + env`, `82px + env`, `84px + env`, `112px + env` y `150px + env` en `prototype/src` no devuelve nada.

Tu respuesta final es un mensaje de 3 líneas (no lo escribas en ningún archivo) y su última línea debe ser exactamente:
ESTADO: HECHO
