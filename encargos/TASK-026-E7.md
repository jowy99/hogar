# TASK-026 (E7) · Navegación móvil de cristal, flotante como en iOS
FILES: prototype/src/ui/TabBar/TabBar.css prototype/src/themes/estilos.css prototype/src/ui/QuickAdd/QuickAdd.css prototype/src/screens/RecetasScreen.css
E2E: responsive|teclado|modo cocina|persistencia sin red|crear y editar|catálogo y detalle
COMMIT: feat(nav): barra inferior flotante de cristal en móvil
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md`. El diseño está decidido: copia el CSS tal cual. Aquí sí se permiten `rgb()` y `white`, solo en los brillos y sombras del cristal. Archivos: solo los de FILES. Capturas al final (abre las dos primeras): `recetas movil lavanda claro`, `hoy movil oceano oscuro`, `receta movil lavanda claro`, `tareas mini citrico claro`. Sin avisos CONTRASTE ni TÁCTIL en la barra. Termina con `ESTADO: HECHO`.

1. `TabBar.css`: sustituye TODO el archivo por:
```css
/* Navegación móvil: cápsula flotante de cristal, como la barra de pestañas de iOS. */
:root{--tab-gap:max(20px,env(safe-area-inset-bottom,0px));--tab-h:calc(64px + var(--tab-gap))}
.tab4{position:fixed;z-index:5;left:max(16px,env(safe-area-inset-left,0px));right:max(16px,env(safe-area-inset-right,0px));bottom:var(--tab-gap);max-width:440px;margin-inline:auto;padding:5px;border-radius:999px;isolation:isolate;
  background:color-mix(in srgb,var(--surface) 74%,transparent);
  -webkit-backdrop-filter:blur(24px) saturate(190%);backdrop-filter:blur(24px) saturate(190%);
  box-shadow:0 12px 32px -10px rgb(0 0 0/.34),0 2px 8px rgb(0 0 0/.08),inset 0 0 0 .5px color-mix(in srgb,var(--fg) 14%,transparent),inset 0 1px 0 rgb(255 255 255/.5),inset 0 -1px 0 rgb(255 255 255/.14)}
.tab4::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none;background:linear-gradient(180deg,rgb(255 255 255/.28),rgb(255 255 255/0) 45%)}
.tab4 nav{display:grid;grid-template-columns:repeat(5,minmax(0,1fr))}
.tab4 button{border:0;background:none;display:grid;justify-items:center;align-content:center;gap:2px;min-width:0;min-height:54px;padding:4px 0;border-radius:999px;font-size:11px;font-weight:600;line-height:1.2;color:var(--fg);transition:background-color .25s,color .25s,scale .2s}
.tab4 svg{width:24px;height:24px;stroke-width:1.8}
.tab4 button[aria-current="page"]{color:var(--accent);background:color-mix(in srgb,var(--accent) 14%,transparent);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--accent) 22%,transparent),inset 0 1px 0 rgb(255 255 255/.35)}
.tab4 button[aria-current="page"] svg{stroke-width:2.2}
.tab4 button:active{scale:.94}
.tab4 button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
:root.sheet-open .tab4{visibility:hidden}
@media (max-width:359px){.tab4{left:10px;right:10px}.tab4 button{font-size:10.5px}}
@media (prefers-reduced-transparency:reduce){.tab4{background:var(--surface);-webkit-backdrop-filter:none;backdrop-filter:none}.tab4::before{display:none}}
@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){.tab4{background:var(--surface)}}
@media (prefers-reduced-motion:reduce){.tab4 button{transition:none}.tab4 button:active{scale:1}}
@media (min-width:900px){:root{--tab-h:0px}.tab4{display:none}}
```
2. `estilos.css`: borra TODAS las reglas cuyo selector empiece por `.tab4` (bloque oscuro de la barra móvil). No toques las de `.side`, `.sitem` ni `.homecard`.
3. Si el texto activo (`--accent`) da CONTRASTE en algún tema, usa para ese botón `color:color-mix(in srgb,var(--accent),var(--fg) 35%)`.
4. `QuickAdd.css`: en `.qadd-one`, `bottom:calc(var(--tab-h) + 14px)`; y el relleno inferior de `.content:has(.qadd-one)`, `calc(var(--tab-h) + 88px)`.
5. `RecetasScreen.css`, en `@media(max-width:767px)`: la barra «Cocinar» pasa a flotar, sin franja: `body:has(.rdetail) .content > .bactions{bottom:calc(var(--tab-h) + 10px);margin:0;padding:0 var(--gutter);background:none;border:0;box-shadow:none}` y `body:has(.rdetail) .content > .bactions .bact{min-height:54px;box-shadow:0 10px 24px -10px rgb(0 0 0/.4)}`.
6. En `TabBar.css`, al final: `@media (max-width:899px){.content:not(:has(.qadd-one)){padding-bottom:calc(var(--tab-h) + 24px)}}`.
