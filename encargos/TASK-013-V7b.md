# TASK-013 (V7b) · Ajustes visuales del detalle de receta

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/screens/RecetasScreen.css` (añade al final) y, si hace falta, la regla `.step-n` que ya existe en ese archivo. No leas otros archivos.

Fallos vistos en una captura a 390 px:
1. **El selector de raciones no cabe** en su tesela: el botón «+» queda cortado. La tesela de raciones pasa a ocupar toda la fila, con el texto a la izquierda y el selector a la derecha:
```css
.statrow .stat:has(.stp){grid-column:1/-1;grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"ic l v";align-items:center;column-gap:10px}
.statrow .stat:has(.stp) .stat-ic{grid-area:ic}
.statrow .stat:has(.stp) .stat-l{grid-area:l;font-size:15px;color:var(--fg)}
.statrow .stat:has(.stp) .stat-v{grid-area:v}
```
2. **El número del paso** queda pegado abajo dentro de su círculo. En `.step-n` añade `line-height:1` y `margin-top:2px` (para alinearlo con la primera línea del texto). Y en `.steps li` añade `line-height:1.45`.
3. **Sin foto, la ilustración ocupa media pantalla.** Añade `.rhero:has(.rart){aspect-ratio:5/2}`.

Comprueba con esta orden desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20`.
