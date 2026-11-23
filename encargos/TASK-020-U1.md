# TASK-020 (U1) · Anillo de foco que sigue la curva

Solo CSS, TRES archivos. Haz los tres reemplazos exactos, nada más.

Causa: `.frow:focus-within` pinta un borde cuadrado dentro de una tarjeta redondeada que lo recorta, y las esquinas se ven oscuras.

1. `prototype/src/ui/Sheet/Sheet.css`. Sustituye
   `.frow:focus-within{box-shadow:inset 0 0 0 2px var(--accent)}`
   por
```css
/* El anillo lleva el radio de la tarjeta: sin él, la esquina redondeada lo recortaba y se oscurecía. */
.frow:has(:focus-visible){box-shadow:inset 0 0 0 2px var(--accent);border-radius:calc(var(--radius) - 1px)}
.frow :is(input:not([type="checkbox"]),select):focus-visible{outline:2px solid transparent;outline-offset:0}
```
2. `prototype/src/screens/AuthScreen.css` línea 22. Sustituye la regla `.afield input:focus-visible{…}` por
   `.afield input:focus-visible{outline:2px solid transparent;border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}`
3. `prototype/src/screens/RecetasScreen.css`. Sustituye la regla `.rsearch input:focus-visible{…}` por
   `.rsearch input:focus-visible{outline:2px solid transparent;box-shadow:inset 0 0 0 2px var(--accent)}`

Comprueba con `npm --prefix prototype run check`. Resume en 3 líneas.
