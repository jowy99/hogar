# TASK-024 (D4) · Ordenar ingredientes y pasos arrastrando

Archivo: `prototype/src/screens/RecipeEditorSheet.tsx` (líneas 50-135) y `.css`. Icono nuevo en `prototype/src/ui/Icon/Icon.tsx`: `grip: <><circle cx="9" cy="6" r="1.4" /><circle cx="15" cy="6" r="1.4" /><circle cx="9" cy="12" r="1.4" /><circle cx="15" cy="12" r="1.4" /><circle cx="9" cy="18" r="1.4" /><circle cx="15" cy="18" r="1.4" /></>`.

- Una zona `useDragZone<HTMLDivElement>` (de `../ui`) que envuelve los dos bloques. Tipo `ing`: `set({ ingredients: moveInList(d.ingredients, (i) => i.key, id, target, before) })`; tipo `step` igual con `steps`.
- Cada fila de ingrediente: `data-drag={`ing:${ing.key}`} data-handle-only="" data-drop={ing.key} data-accept="ing" data-sort=""`. Cada paso igual con `step`.
- Al principio de cada fila, un asidero: `<button type="button" className="drag-handle" data-handle="" aria-label={`Mover ingrediente ${n + 1}: flechas arriba y abajo`} onKeyDown={…}><Icon name="grip" /></button>` (en pasos, «Mover paso N…»). Con ArrowUp o ArrowDown mueve la fila una posición (usa `moveInList` con el vecino), hace `preventDefault()` y conserva el foco en el asidero (la clave de React no cambia, así que el foco se mantiene solo).
- CSS: ajusta la rejilla de `.ing-row` y `.step-row` para una columna más de 44 px al principio, sin desbordar a 320 px. En `.ing-row`, si no cabe, el asidero ocupa la primera columna de las dos filas de la rejilla.

Comprueba con `npm --prefix prototype run check`. Resume en 3 líneas.
