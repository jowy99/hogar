# TASK-026 (D2) · Hoy: columna de hoy y filas de Semana
FILES: prototype/src/screens/HoyScreen.css prototype/src/screens/HoyScreen.tsx
E2E: #hoy|turnos|escritorio|teclado|Menú: mover|comidas completas
COMMIT: fix(hoy): columna de hoy continua y filas de la semana redondeadas
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: menu-hoy, semana. Archivos: solo los de FILES. Todo funciona: corrige SOLO esta lista y no busques más. Máximo 15 minutos y 4 imágenes.

1. `menu-hoy pc costa claro`: la banda `--tint-bg` de hoy no incluye la cabecera y se corta entre Comida y Cena. Debe ser una sola banda continua: la misma clase de hoy en el `th` y en las celdas de Comida y Cena, sin huecos (`border-spacing` vertical 0; la separación, con relleno de celda), radio arriba en la cabecera y abajo en Cena.
2. El número de hoy va dentro de un círculo de 32 px relleno con `--accent` y texto `--accent-fg`.
3. `semana movil costa claro`: las filas de tareas de cada día son un rectángulo blanco de esquinas rectas. Agrúpalas en una tarjeta `--surface` con radio `--radius-sm` y `overflow:hidden`, con separadores `--sep` entre filas. Conserva `data-drop`, `data-accept` y las filas `TaskRow`/`TurnRow` tal cual.
4. La tira de días ocupa todo el ancho: siete columnas iguales.
