# TASK-026 (E2B) · Recetas: filtros en varias líneas
FILES: prototype/src/screens/RecetasScreen.tsx prototype/src/screens/RecetasScreen.css
E2E: #recetas|catálogo y detalle
COMMIT: fix(recetas): filtros visibles y buscador sin cortar a 320 px
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md`. Copia exactamente esto y nada más. Captura al final: `recetas movil lavanda claro` (los cuatro filtros se ven enteros, en dos líneas). Termina con `ESTADO: HECHO`.

1. En `RecetasScreen.tsx`, el `<ChipBar label="Filtrar recetas">…</ChipBar>` va dentro de `<div className="rfilters">…</div>` (si ya lo está, déjalo).
2. En `RecetasScreen.css` (sustituye las reglas `.rfilters` que haya):
```css
.rfilters .chipbar{flex-wrap:wrap;overflow:visible;padding:0 var(--gutter);margin:0;gap:var(--sp-2);mask-image:none}
.rfilters{margin-bottom:var(--sp-3)}
@media (max-width:359px){.rsearch input{font-size:16px;padding-left:44px;padding-right:var(--sp-3);letter-spacing:-.02em}}
```
