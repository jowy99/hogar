# TASK-026 (K4B) · Logotipo de Apple y remates de Cuenta
FILES: prototype/src/ui/BrandButton/BrandButton.css prototype/src/screens/CalendarFeedSheet.css prototype/src/ui/Sheet/Sheet.css
E2E: acceso|#ajustes|teclado|crear y editar
COMMIT: fix(ui): logotipo de Apple visible, enlace en una línea y separadores en Cuenta
PATCH:
PRE:

Visto en captura. Solo estos cambios, copiados tal cual. No leas `REGLAS-UI.md`, sin imágenes, git ni documentos.
1. `BrandButton.css`: el logotipo de Apple no se ve porque `base.css` pone `svg{fill:none}` y gana al atributo. Añade `.bbtn-apple .bbtn-logo{fill:#fff}`.
2. `CalendarFeedSheet.css`: las reglas de `.cfeed-link` no son las del encargo (la dirección ocupa tres líneas). Sustituye las cuatro reglas que empiezan por `.cfeed-link` por:
```css
.cfeed-link{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:var(--sp-2);padding-left:var(--sp-4);border-radius:999px;background:var(--fill)}
.cfeed-link code{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;user-select:all;-webkit-user-select:all}
.cfeed-link button{min-height:48px;padding:0 var(--sp-5);border:0;border-radius:999px;background:none;color:var(--accent);font:650 15px var(--text);cursor:pointer}
.cfeed-link button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
```
   y `.cfeed-btn`: `box-shadow:inset 0 0 0 1.5px var(--line)` pasa a `box-shadow:none`.
3. `Sheet.css`: en `.group > .frow:has(> input[type="checkbox"])` añade `border-bottom:1px solid var(--sep)`; en `.sheet .group > .frow:has(> input[type="checkbox"])` añade `border-bottom:0`; y en `.sheet-btn`, `border-radius:var(--radius-sm)` pasa a `border-radius:999px`.
Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 3 líneas y la última debe ser exactamente:
ESTADO: HECHO
