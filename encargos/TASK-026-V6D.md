# TASK-026 (V6D) · Compra: cabecera y avisos
FILES: prototype/src/screens/CompraScreen.tsx prototype/src/screens/CompraScreen.css
E2E: #compra|[Cc]ompra|súper|persistencia sin red
COMMIT: fix(compra): resumen bajo el título y aviso del menú completo
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: compra. Archivos: solo los de FILES. No cambies lógica, arrastre ni nombres accesibles. Todo funciona: solo coloca bien.

Fallos vistos en `compra movil costa claro`:
1. El resumen («5 por comprar», barra y Pasillos) está ENCIMA del título y sobre el paisaje. Va debajo de «Desde el menú», en una tarjeta `--surface` de 16 px de relleno, primer bloque de `.compra-body`.
2. Dentro: «5» grande y «por comprar» a la izquierda, «Pasillos» como interruptor de 44 px a la derecha; debajo, la barra de progreso a todo el ancho y 8 px de alto. El icono de Pasillos no puede ser `fork`.
3. El aviso del menú toca los dos bordes de la pantalla y corta su texto («Según el menú: …»): mismos márgenes que la lista; texto completo en su línea y el botón debajo, a todo el ancho en móvil.
4. `PEGADOS`: 16-24 px entre título, resumen, aviso y lista.
