# TASK-019 (UI1) · Recetas en dos columnas en tablet

Cambia SOLO la línea 19 de `prototype/src/screens/RecetasScreen.css`. No leas ni cambies otros archivos.

Hoy, la línea 19 es:
```css
@media (min-width:900px){.rlist{grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:var(--sp-4)}.rlist .rcard{margin:0}}
```
Sustitúyela por estas dos líneas:
```css
@media (min-width:600px){.rlist{grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:var(--sp-3);padding-inline:var(--gutter)}.rlist .rcard{margin:0}}
@media (min-width:900px){.rlist{grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:var(--sp-4)}}
```
Contexto: `--gutter` vale 16px en móvil y tablet, y 0 desde 900px. Las tarjetas `.rcard` traen `margin: 0 var(--gutter)`; en la rejilla el margen pasa al contenedor.

Comprueba con `npm --prefix prototype run lint` y `npm --prefix prototype run build`. Resume en 3 líneas.
