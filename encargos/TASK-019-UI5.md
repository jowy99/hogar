# TASK-019 (UI5) · Compra en escritorio: lista con ancho de lectura

Cambia SOLO `prototype/src/screens/CompraScreen.tsx` (líneas 99-108) y añade una línea al final de `prototype/src/screens/CompraScreen.css`. No leas otros archivos.

En escritorio, la lista «Por comprar» ocupa ~1080 px: el nombre queda a más de 1000 px de su cantidad y cuesta seguir la fila.

1. En `CompraScreen.tsx`, envuelve en `<div className="compra-list">…</div>`:
   - el `<GroupedSection header="Por comprar" …>{porComprar.map(itemRow)}</GroupedSection>` (rama `: ` del ternario `byAisle`), y
   - el `<GroupedSection header="Comprado" …>` de la línea ~108 (dentro del `&&`, envuelve solo la `GroupedSection`).
   No envuelvas la rama `byAisle` (`<div className="cols">`), que ya reparte en columnas.
2. Al final de `CompraScreen.css` añade:
   ```css
   @media (min-width:900px){.compra-list{max-width:760px}}
   ```

No cambies nada más. Comprueba con `npm --prefix prototype run check`. Resume en 3 líneas.
