# TASK-026 (V5B) · Hoy › Semana
FILES: prototype/src/screens/HoyScreen.tsx prototype/src/screens/HoyScreen.css
E2E: #hoy|turnos|escritorio|teclado
COMMIT: fix(hoy): vista de semana completa, con tira de días y zonas de arrastre
PATCH: 
PRE: 

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: semana. Archivos: solo los de FILES.

Ya hay un intento anterior aplicado en el árbol: no empieces de cero. Compara con «Cómo debe quedar», arregla lo que falle y completa lo que falte.

Cómo debe quedar (función `Week`):
Ahora son siete listas iguales y largas. Móvil: tira superior de 7 días pulsables (letra y número, punto si hay algo, hoy relleno) que desplaza al día, y cada día como bloque compacto: cabecera con el día grande y un resumen «2 comidas, 3 tareas»; las comidas en una fila de dos (Comida y Cena) con `<Plate>` de 44 px y nombre; después eventos y tareas. Un día vacío ocupa una sola línea. Escritorio (≥ 1100 px): siete columnas con la misma estructura, la de hoy con fondo `--tint-bg`. Conserva las zonas de arrastre: `data-drop` del día, `data-accept="task event"` y los `TaskRow`/`TurnRow` tal cual. Conserva el encabezado de cada día con el mismo texto.
