# TASK-026 (D2C) · Hoy a 320 px: plato que tapa los minutos
FILES: prototype/src/screens/HoyScreen.css
E2E: #hoy|turnos|escritorio|teclado
COMMIT: fix(hoy): plato y datos de la cena sin pisarse a 320 px
PATCH:
PRE:

Medido en captura a 320 px: en cítrico el plato tapa «45 min»; en azafrán «3 raciones · 45 min» queda suelto, sin decir que es la cena. Criterio `ui-spacing`: el dato va junto a su etiqueta; ningún elemento tapa texto. No leas `REGLAS-UI.md`, no uses git ni documentos. Solo estos cambios en `HoyScreen.css`:
1. Dentro de `@media (max-width:379px)` de mosaico (línea del `.td-cena … font-size:24px`), añade: `:root[data-skin="mosaico"] .td-cena .td-dish{width:150px;right:-40px;bottom:-40px}` y `:root[data-skin="mosaico"] .td-cena .td-meal-b small{z-index:1}`. Comprueba que esa consulta queda DESPUÉS de la regla `:root[data-skin="mosaico"] .td-dish{…width:210px…}`; si no, muévela justo detrás de la regla `.td-comida .td-dish{width:126px…}`.
2. En `@media (max-width: 359px)` de revista: cambia `.td-cena .td-meal-b small{justify-self:center}` por `:root[data-skin="revista"] .td-cena .td-meal-b small{justify-self:start}` y añade, al FINAL del archivo, `@media (max-width:359px){:root[data-skin="revista"] .td-cena .td-h{position:static;width:auto;height:auto;overflow:visible;clip-path:none;margin:var(--sp-3) 0 0}}`.
Capturas al final (abre las dos): `npm --prefix prototype run capturas -- hoy mini citrico claro` y `npm --prefix prototype run capturas -- hoy mini azafran claro`. El aviso APRETADO de «Tortilla de patatas» en azafrán es falso (texto oculto a propósito). Después `npm --prefix prototype run check`.
Aceptación: se lee «3 raciones · 45 min» entero en las dos; en azafrán aparece «Cena» encima.
Tu respuesta final es un mensaje de 3 líneas (no lo escribas en ningún archivo) y la última debe ser exactamente:
ESTADO: HECHO
