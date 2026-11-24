# TASK-026 (N2) · Barra móvil: material y forma de cristal
FILES: prototype/src/ui/TabBar/TabBar.css prototype/src/themes/estilos.css prototype/src/ui/QuickAdd/QuickAdd.css prototype/src/screens/RecetasScreen.css
E2E: responsive|teclado|modo cocina|persistencia sin red|crear y editar|catálogo y detalle
COMMIT: feat(nav): barra móvil flotante de cristal
PATCH:
PRE:

Dirección A, aprobada por el usuario: no propongas otra. Copia el CSS tal cual. Aquí sí se permiten `rgb()`, solo en brillos y sombras. No leas `REGLAS-UI.md`. No toques TSX, documentos ni git.

Criterios aplicados: Apple HIG (barra flotante con etiquetas, sin cristal sobre cristal: el botón + sigue opaco); `color-system` (activa 4,85 e inactiva 4,95 en el peor caso, sin contar el desenfoque: no cambies los porcentajes); `ui-spacing` (8 px mínimo, contenido reserva la barra); `frontend-director` (44 px, foco, transparencia, contraste y movimiento reducidos).

1. `TabBar.css`: sustituye TODO el archivo por:
```css
/* Navegación móvil: cápsula flotante de cristal (dirección A, 24-11-2026). Contraste comprobado sin contar el desenfoque. */
:root{
  --tab-gap:max(14px,calc(env(safe-area-inset-bottom,0px) - 12px));
  --tab-h:calc(64px + var(--tab-gap));
  --gl-tint:color-mix(in srgb,var(--surface) 76%,transparent);
  --gl-lens:light-dark(color-mix(in srgb,color-mix(in srgb,var(--accent) 14%,var(--surface)) 88%,transparent),color-mix(in srgb,color-mix(in srgb,var(--accent) 22%,var(--surface)) 88%,transparent));
  --gl-ink:color-mix(in srgb,var(--fg) 88%,var(--muted));
  --gl-on:light-dark(var(--accent),color-mix(in srgb,var(--accent) 50%,var(--fg)));
  --gl-rim-a:light-dark(rgb(255 255 255/.95),rgb(255 255 255/.42));
  --gl-rim-b:light-dark(rgb(255 255 255/.25),rgb(255 255 255/.06));
  --gl-edge:light-dark(rgb(0 0 0/.07),rgb(0 0 0/.4));
  --gl-low:light-dark(rgb(0 0 0/.12),rgb(0 0 0/.5));
  --gl-sh:0 14px 34px -12px light-dark(rgb(0 0 0/.3),rgb(0 0 0/.7)),0 2px 6px light-dark(rgb(0 0 0/.07),rgb(0 0 0/.35));
}
.tab4{position:fixed;z-index:5;left:max(16px,env(safe-area-inset-left,0px));right:max(16px,env(safe-area-inset-right,0px));bottom:var(--tab-gap);box-sizing:border-box;height:64px;max-width:440px;margin-inline:auto;padding:4px;border-radius:999px;isolation:isolate;background:var(--gl-tint);-webkit-backdrop-filter:blur(18px) saturate(180%);backdrop-filter:blur(18px) saturate(180%);box-shadow:var(--gl-sh),0 0 0 .5px var(--gl-edge)}
/* Borde luminoso: solo el contorno, con la luz arriba a la izquierda. */
.tab4::before{content:"";position:absolute;inset:0;z-index:2;padding:1.25px;border-radius:inherit;pointer-events:none;background:linear-gradient(160deg,var(--gl-rim-a),var(--gl-rim-b) 30%,transparent 50%,var(--gl-rim-b) 72%,var(--gl-rim-a));-webkit-mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
/* Volumen: brillo interior arriba y sombra interior abajo. */
.tab4::after{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none;box-shadow:inset 0 6px 12px -8px var(--gl-rim-a),inset 0 -8px 14px -10px var(--gl-low)}
.tab4 nav{position:relative;height:100%;display:grid;grid-template-columns:repeat(5,minmax(0,1fr))}
.tab4 button{position:relative;border:0;background:none;display:grid;justify-items:center;align-content:center;gap:2px;min-width:0;min-height:44px;padding:0;border-radius:999px;font-size:11px;font-weight:600;line-height:1.2;color:var(--gl-ink);transition:scale .2s}
.tab4 svg{width:24px;height:24px;stroke-width:1.8}
.tab4 button[aria-current="page"]{color:var(--gl-on);font-weight:700;background:var(--gl-lens);box-shadow:inset 0 1px 0 var(--gl-rim-b),inset 0 0 0 .5px color-mix(in srgb,var(--accent) 20%,transparent)}
.tab4 button[aria-current="page"] svg{stroke-width:2.2}
.tab4 button:active{scale:.95}
.tab4 button:focus-visible{outline:2px solid var(--gl-on);outline-offset:-3px}
:root.sheet-open .tab4{visibility:hidden}
/* Fundido del contenido bajo la barra (scroll edge effect). */
.shell::after{content:"";position:fixed;left:0;right:0;bottom:0;z-index:2;height:calc(var(--tab-h) + 28px);pointer-events:none;background:linear-gradient(to top,var(--bg) 18%,color-mix(in srgb,var(--bg) 70%,transparent) 52%,transparent)}
@media (max-width:359px){.tab4{left:10px;right:10px}.tab4 button{font-size:10.5px}}
/* Horizontal: icono y texto en línea, menos altura. */
@media (max-height:480px) and (max-width:899px){:root{--tab-gap:10px;--tab-h:58px}.tab4{height:48px;padding:2px;max-width:560px}.tab4 button{grid-auto-flow:column;align-items:center;justify-content:center;gap:6px}.tab4 svg{width:20px;height:20px}}
@media (prefers-reduced-transparency:reduce){.tab4{background:var(--surface);-webkit-backdrop-filter:none;backdrop-filter:none}.tab4::after{display:none}}
@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){.tab4{background:color-mix(in srgb,var(--surface) 94%,transparent)}}
@media (prefers-contrast:more){.tab4{background:var(--surface);box-shadow:0 0 0 1.5px var(--fg)}.tab4::before,.tab4::after{display:none}.tab4 button[aria-current="page"]{box-shadow:inset 0 0 0 2px var(--gl-on)}}
@media (forced-colors:active){.tab4{border:1px solid ButtonText}.tab4 button[aria-current="page"]{outline:2px solid Highlight;outline-offset:-3px}}
@media (prefers-reduced-motion:reduce){.tab4 button{transition:none}.tab4 button:active{scale:1}}
@media (min-width:900px){:root{--tab-h:0px}.tab4,.shell::after{display:none}}
```
2. `estilos.css`: borra las seis reglas cuyo selector empieza por `.tab4` (bloque «Barra de pestañas en móvil») y cambia su comentario por `/* ── Móvil ── */`. No toques `.side`, `.sitem`, `.homecard` ni `.content`.
3. `QuickAdd.css`: en `.qadd-one`, `z-index:3` pasa a `z-index:4`. `bottom` ya usa `--tab-h`: no lo cambies.
4. `RecetasScreen.css`, `@media(max-width:767px)`: la regla de `.bactions` pasa a `body:has(.rdetail) .content > .bactions{bottom:calc(var(--tab-h) + var(--sp-3));z-index:4;margin:0;padding:0 var(--gutter);background:none;border:0;box-shadow:none}` y añade debajo `body:has(.rdetail) .content > .bactions .bact{box-shadow:0 10px 24px -10px var(--sh)}`.

Casos límite: 320 px sin etiquetas cortadas; horizontal 844x390; oscuro en océano y cítrico; detalle de receta con «Cocinar».
Comprueba con `npm --prefix prototype run check` y estas dos capturas (ábrelas): `npm --prefix prototype run capturas -- hoy movil oceano oscuro` y `npm --prefix prototype run capturas -- tareas mini azafran claro`.
Aceptación: sin avisos TÁCTIL ni DESBORDE de la barra; `grep -n tab4 prototype/src/themes/estilos.css` no devuelve nada.

Tu respuesta final es un mensaje de 4 líneas (no lo escribas en ningún archivo) y su última línea debe ser exactamente:
ESTADO: HECHO
