# TASK-026 (A1) · Dirección «Aire»: base neutra y un solo acento
FILES: prototype/scripts/temas.mjs prototype/src/App.tsx prototype/src/screens/HoyScreen.css prototype/src/screens/WeekGrid.css prototype/src/styles/tokens.css prototype/src/themes/estilos.css prototype/src/themes/temas.css prototype/src/themes/temas.ts prototype/src/ui/ListRow/ListRow.css prototype/src/screens/MenuScreen.css prototype/src/screens/MenuScreen.tsx prototype/src/screens/CompraScreen.css prototype/src/ui/Banner/Banner.css prototype/src/screens/WeekGrid.tsx
E2E: responsive|#hoy|#menu|[Cc]ompra|escritorio|aspecto|teclado|catálogo y detalle
COMMIT: feat(aspecto): dirección Aire, base neutra y un solo acento por tema
PATCH: AIRE
PRE:

El lanzador ya ha puesto en el árbol el patrón (tokens, Hoy, cabeceras, tarjetas, escritorio), aprobado por el usuario. No lo rehagas ni lo reviertas. Falta aplicarlo a Menú y Compra. No leas `REGLAS-UI.md`, sin git ni documentos. No ejecutes `temas.mjs`.
1. Menú: la barra de color de cada comida (`.rc-bar` en `MenuScreen.tsx`/`MenuScreen.css`) solo lleva color si la receta tiene uno elegido; sin él, `var(--line)`. Busca `rc-bar` con grep y cambia solo el valor por defecto (hoy usa `--c-menu` o el color del área).
2. `Banner.css`: `.banner.info{background:var(--tint-bg)…}` pasa a `background:var(--surface)`.
3. `CompraScreen.css`: `.plan-notice` sin borde (`border:0`). `.plan-notice-btn`: `border:0;border-radius:999px;background:var(--tint-bg);color:var(--accent);font-weight:650;padding:0 var(--sp-5)`; en `:hover` quita `border-color`. `.toggle-aisle`: `border:0;border-radius:999px;background:var(--fill);padding:0 var(--sp-4)`; `.toggle-aisle.on` con `background:var(--tint-bg)` y sin `border-color`. `.product-circle`: fondo `var(--fill)`.
4. Compra en móvil, huecos iguales de 24 px: `.compra-body` ya tiene `gap:var(--sp-6)`; quita `margin-bottom` del último bloque de `.compra-side` (`.compra-side > :last-child{margin-bottom:0}`) y el margen superior del primer `.gsec` de la lista (`.compra-main .gsec:first-child{margin-top:0}`).
Capturas (ábrelas): `npm --prefix prototype run capturas -- compra movil costa claro` y `npm --prefix prototype run capturas -- menu movil oceano oscuro`. Sin CONTRASTE ni DESBORDE nuevos. Después `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 4 líneas y la última debe ser exactamente:
ESTADO: HECHO
