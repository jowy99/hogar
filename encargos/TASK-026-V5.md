# TASK-026 (V5) · Hoy › Semana

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vista(s) de captura: semana. Archivos: `prototype/src/screens/HoyScreen.tsx` (solo la función `Week`), `prototype/src/screens/HoyScreen.css`.

Ahora son siete listas iguales y largas. Móvil: tira superior de 7 días pulsables (letra y número, punto si hay algo, hoy relleno) que desplaza al día, y cada día como bloque compacto: cabecera con el día grande y un resumen «2 comidas, 3 tareas»; las comidas en una fila de dos (Comida y Cena) con `<Plate>` de 44 px y nombre; después eventos y tareas. Un día vacío ocupa una sola línea. Escritorio (≥ 1100 px): siete columnas con la misma estructura, la de hoy con fondo `--tint-bg`. Conserva las zonas de arrastre: `data-drop` del día, `data-accept="task event"` y los `TaskRow`/`TurnRow` tal cual. Conserva el encabezado de cada día con el mismo texto.
