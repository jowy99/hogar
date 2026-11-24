# TASK-026 (E6B) · Cerrar el botón + redondo
FILES: prototype/src/screens/HoyScreen.tsx prototype/src/screens/TareasScreen.tsx prototype/src/screens/CompraScreen.tsx prototype/src/ui/QuickAdd/QuickAdd.tsx prototype/src/ui/QuickAdd/QuickAdd.css prototype/e2e/teclado.spec.ts
E2E: offline|teclado|#hoy|#tareas|#compra|[Cc]ompra|Tareas: arrastrar|editar una tarea|plan de limpieza|súper
COMMIT: feat(añadir): botón redondo en Hoy, Tareas y Compra
PATCH: E6
PRE:

Objetivo: el trabajo de E6 ya está en el árbol (lo pone el lanzador). Solo falta el nombre accesible del botón. No leas `REGLAS-UI.md`, no abras imágenes y no rehagas nada de E6.

Problema medido: las E2E buscan un botón «Añadir tarea» y ahora se llama «Nueva tarea». El resto de la app usa «Añadir receta» y «Añadir artículo».

Pasos (cuatro cambios de texto, nada más):
1. `prototype/src/screens/HoyScreen.tsx`: `<QuickAction label="Nueva tarea"` pasa a `label="Añadir tarea"`.
2. `prototype/src/screens/TareasScreen.tsx`: igual.
3. `prototype/src/screens/CompraScreen.tsx`: `<QuickAction label="Nuevo artículo"` pasa a `label="Añadir artículo"`. No toques el `title="Nuevo artículo"` de la hoja.
4. `prototype/e2e/teclado.spec.ts` línea 80: `'Nueva tarea'` pasa a `'Añadir tarea'`. Es el único cambio permitido en pruebas.

Restricciones: no toques `HANDOFF.md`, documentos ni otros archivos. Sin git. Los títulos de las hojas («Nueva tarea», «Nuevo artículo») no cambian.

Comprueba con `npm --prefix prototype run check`. Aceptación: 581 pruebas, sin errores de tipos, y el botón se llama «Añadir tarea» en Hoy y Tareas y «Añadir artículo» en Compra.

Tu respuesta final es un mensaje de 3 líneas (no lo escribas en ningún archivo) y su última línea debe ser exactamente:
ESTADO: HECHO
