# TASK-026 (E2) · Recetas: buscador, filtros y botón +
FILES: prototype/src/screens/RecetasScreen.tsx prototype/src/screens/RecetasScreen.css prototype/src/ui/QuickAdd/QuickAdd.tsx prototype/src/ui/QuickAdd/QuickAdd.css prototype/src/ui/Icon/Icon.tsx
E2E: #recetas|catálogo y detalle|crear y editar|persistencia sin red|#menu
COMMIT: feat(recetas): buscador con lupa y botón de añadir redondo
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md`. El diseño está decidido: aplícalo tal cual, no lo interpretes ni amplíes. Archivos: solo los de FILES. No cambies lógica ni nombres accesibles. Máximo 15 minutos y 3 imágenes. Capturas al final: `recetas movil lavanda claro`, `recetas movil oceano oscuro`, `recetas portatil lavanda claro`. Sin SOLAPADO, APRETADO, RECORTADO, DESBORDE ni TÁCTIL. Termina con `ESTADO: HECHO`.

1. `Icon.tsx`: añade `search` (lupa: círculo `cx=11 cy=11 r=7` y línea de `16.5 16.5` a `21 21`), con el mismo estilo que los demás.
2. Buscador: `<Icon name="search" className="rsearch-ic" />` delante del `input` dentro de `.rsearch`. CSS:
```css
.rsearch{position:relative;margin:var(--sp-2) var(--gutter) var(--sp-3)}
.rsearch input{width:100%;height:52px;padding:0 var(--sp-4) 0 48px;border-radius:999px;border:1.5px solid var(--control);background:var(--surface);color:var(--fg);font:500 17px var(--text);box-shadow:var(--card-sh)}
.rsearch-ic{position:absolute;left:18px;top:50%;translate:0 -50%;width:20px;height:20px;color:var(--fg);pointer-events:none}
```
   Conserva las reglas de `::placeholder` y foco. En escritorio, máximo 560 px y alineado a la izquierda con las tarjetas.
3. Filtros: en la pantalla de recetas se parten en varias líneas (`flex-wrap:wrap;overflow:visible`), acotado con un contenedor propio (`.rfilters`), sin tocar `Chip`. 12 px hasta la lista.
4. `QuickAction`: botón redondo de 56 px solo con el icono `plus` de 26 px; el texto pasa a `aria-label={label}`. Fondo `--accent`, sombra `0 6px 18px -6px var(--sh)`, a 16 px de la derecha y 16 px por encima de la navegación.
5. `.content:has(.qadd-one)` en móvil: relleno inferior de 150 px más la zona segura para que el botón no tape la última receta.
