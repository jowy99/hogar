# TASK-026 (D1) · Recetas: buscador y añadir
FILES: prototype/src/screens/RecetasScreen.css prototype/src/ui/QuickAdd/QuickAdd.css
E2E: #recetas|catálogo y detalle|crear y editar|#compra|#tareas|#menu
COMMIT: fix(recetas): buscador y botón de añadir bien colocados
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: recetas, compra. Archivos: solo los de FILES. Todo funciona: corrige SOLO esta lista y no busques más. Máximo 15 minutos y 4 imágenes.

En `movil costa claro`:
1. El buscador es una caja gris translúcida sobre el paisaje: fondo `--surface` opaco, borde `--line`, 48 px de alto, radio `--radius-sm` y 16 px de margen lateral.
2. «Añadir receta» (`.qadd-one`) está pegado al borde izquierdo: va a la derecha, con `right:16px;left:auto`, 12 px por encima de la navegación, y no pinta ninguna franja ni línea a lo ancho. Comprueba qué regla le pone `left:0` o borde (`.qadd` es la barra de las otras pantallas).
3. Entre la barra `.qadd` de Compra y Tareas y la navegación asoma el contenido: baja la barra hasta tocar la navegación (mide unos 66 px más la zona segura) y que sea opaca.
4. 12 px entre los filtros y la primera receta.
