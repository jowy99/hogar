# TASK-026 (E3) · Receta en pantallas anchas
FILES: prototype/src/screens/RecetasScreen.tsx prototype/src/screens/RecetasScreen.css
E2E: detalle-receta|catálogo y detalle|modo cocina|persistencia sin red|crear y editar|editar una receta
COMMIT: fix(recetas): receta en pantallas anchas con aire y botón de cocinar
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md`. El diseño está decidido: aplícalo tal cual, no lo interpretes ni amplíes. Archivos: solo los de FILES. No cambies lógica ni nombres accesibles. Máximo 15 minutos y 3 imágenes. Capturas al final: `receta portatil lavanda claro`, `receta movil lavanda claro`. Sin SOLAPADO, APRETADO, RECORTADO, DESBORDE ni TÁCTIL. Termina con `ESTADO: HECHO`.

Solo `@media (min-width:768px)`; el móvil está bien y no se toca.
1. `.rdetail`: `column-gap:var(--sp-10)`; `.rdetail-side` sin relleno derecho. `.rhero` con radio `var(--radius)` y `margin-top:var(--sp-4)`.
2. La columna derecha empieza a la misma altura que la portada (`.rdetail-main{padding-top:var(--sp-4)}`) y no se pega a ella.
3. «Cocinar» (`.rcook`) no se ve: va en la columna izquierda, debajo de las raciones, a todo el ancho de la columna y 52 px de alto. Muévelo dentro de `.rdetail-side` si está fuera; sigue habiendo un solo «Cocinar» visible.
4. El título de la receta, 28 px; 16 px entre portada y título.
