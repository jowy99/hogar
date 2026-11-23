# TASK-026 (V1) · Barra de añadir rápido

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vista(s) de captura: compra, tareas. Archivos: `prototype/src/ui/QuickAdd/QuickAdd.tsx` y `.css`.

Problema: parece flotar sobre una sombra gris sucia, «Detalles» parece un botón apagado y el texto queda perdido. Debe ser una barra anclada justo encima de la navegación, a todo el ancho, con fondo `--bg` opaco, borde superior `--line` y relleno 12 px 16 px; dentro, un campo redondeado de 48 px (`--surface`, borde `--control`) con icono `plus` a la izquierda y, a la derecha, un botón redondo de 48 px relleno con `--accent`: con texto escrito añade (icono `check`), vacío abre los detalles (icono `pencil`, mismo `aria-label` que ahora). Sin sombras difusas. `QuickAction` sigue siendo un botón redondeado a la derecha, pero con la misma separación de la navegación.
