# TASK-026 (D2) · Hoy: columna de hoy y platos a 320 px
FILES: prototype/src/screens/HoyScreen.css prototype/src/screens/HoyScreen.tsx
E2E: #hoy|turnos|escritorio|teclado|Menú: mover|comidas completas
COMMIT: fix(hoy): columna de hoy continua y platos sin apretar a 320 px
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: menu-hoy, hoy. Archivos: solo los de FILES. Todo funciona: corrige SOLO esta lista y no busques más. Máximo 15 minutos y 4 imágenes.

1. `menu-hoy pc costa claro`: la banda `--tint-bg` de hoy no incluye la cabecera y se corta entre Comida y Cena. Debe ser una sola banda continua: la misma clase de hoy en el `th` y en las celdas de Comida y Cena, sin huecos (`border-spacing` vertical 0; la separación, con relleno de celda), radio arriba en la cabecera y abajo en Cena.
2. El número de hoy va dentro de un círculo de 32 px relleno con `--accent` y texto `--accent-fg`.
3. `hoy mini azafran claro`: el nombre «Tortilla de patatas» (`.td-name`) sale letra a letra, 17 líneas. A 320 px, los platos del día van uno debajo de otro o el nombre debajo del plato, a todo el ancho. El aviso APRETADO debe desaparecer.
4. `hoy mini azafran claro`: CONTRASTE 3.0 en el botón «Hoy» del conmutador: texto del botón pulsado en `--fg` (si está en `SegmentedControl.css`, acótalo en `HoyScreen.css`).
NO toques la vista Semana (`.wk-cols`, `.wk-col`, `.wk-plate`, `.wk-bar`, `.wk-pick`): ya está rehecha.
