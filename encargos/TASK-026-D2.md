# TASK-026 (D2) · Hoy: platos a 320 px
FILES: prototype/src/screens/HoyScreen.css prototype/src/screens/HoyScreen.tsx
E2E: #hoy|turnos|escritorio|teclado|Menú: mover|comidas completas
COMMIT: fix(hoy): platos del día sin apretar a 320 px
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: hoy. Archivos: solo los de FILES. Todo funciona: corrige SOLO esta lista y no busques más. Máximo 15 minutos y 4 imágenes.

1. `hoy mini azafran claro`: el nombre «Tortilla de patatas» (`.td-name`) sale letra a letra, 17 líneas. A 320 px, los platos del día van uno debajo de otro o el nombre debajo del plato, a todo el ancho. El aviso APRETADO debe desaparecer.
2. `hoy mini azafran claro`: CONTRASTE 3.0 en el botón «Hoy» del conmutador: texto del botón pulsado en `--fg` (si está en `SegmentedControl.css`, acótalo en `HoyScreen.css`).
NO toques el menú de la semana (`.wm*`, `WeekMeals`) ni la vista Semana (`.wk-cols`, `.wk-col`, `.wk-plate`, `.wk-bar`, `.wk-pick`): ya está rehecha.
