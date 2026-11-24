# TASK-026 (D2B) · Hoy: recuperar los nombres grandes de cítrico y ordenar azafrán a 320 px
FILES: prototype/src/screens/HoyScreen.css
E2E: #hoy|turnos|escritorio|teclado
COMMIT: fix(hoy): nombres de plato grandes en mosaico y comida ordenada a 320 px
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md`. Copia exactamente esto en `HoyScreen.css` y nada más. Capturas al final: `hoy mini citrico claro`, `hoy mini azafran claro` (abre las dos). Termina con `ESTADO: HECHO`.

1. Justo antes de `:root[data-skin="mosaico"] .td-meal-b::after`, o junto a las demás reglas de `.td-meal` de mosaico fuera de `@media`, vuelve a poner (se borraron por error):
```css
:root[data-skin="mosaico"] .td-meal-b .td-name{font-size:24px;font-weight:750;letter-spacing:-.03em;line-height:1.03;max-width:6.5em;position:relative;z-index:1}
:root[data-skin="mosaico"] .td-cena .td-meal-b .td-name{font-size:30px}
@media (max-width:379px){:root[data-skin="mosaico"] .td-cena .td-meal-b .td-name{font-size:24px;max-width:5em}}
```
2. En `@media (min-width:900px)`, el selector `:root[data-skin="mosaico"] .td-cena .td-name{font-size:54px}` pasa a `:root[data-skin="mosaico"] .td-cena .td-meal-b .td-name{font-size:54px}`.
3. En `@media (max-width: 359px)` de revista, sustituye la regla de `.td-name` por:
```css
  :root[data-skin="revista"] .td-comida .td-meal-b{display:grid;justify-items:start;gap:2px;text-align:left}
  :root[data-skin="revista"] .td-cena .td-meal-b small{justify-self:center}
```
