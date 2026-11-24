# TASK-026 (V7D) · Receta: segunda vuelta
FILES: prototype/src/screens/RecetasScreen.tsx prototype/src/screens/RecetasScreen.css
E2E: detalle-receta|catálogo y detalle|modo cocina|persistencia sin red|crear y editar|editar una receta|#recetas
COMMIT: fix(recetas): portada a sangre, datos completos y botón de cocinar
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: receta, recetas. Archivos: solo los de FILES. Todo funciona: corrige SOLO esta lista, vista en `movil costa claro`, y comprueba `mini` y `pc`.

1. La portada deja franjas del paisaje a los lados: en móvil va de borde a borde (margen negativo igual a `--gutter` o fuera del contenedor con relleno) y sin verse el paisaje.
2. La flecha de volver apunta hacia arriba: debe apuntar a la izquierda.
3. La fila de datos se corta por la derecha (el tipo de comida no se lee): tres datos en rejilla de columnas iguales, cada uno con su texto («30 min», «Raciones» con Stepper, «Comida»), sin desbordar a 320 px.
4. Debajo hay el doble de margen lateral: título, pestañas e ingredientes van a 16 px del borde.
5. «Cocinar» no se ve al abrir en móvil: barra fija sobre la navegación, fondo `--bg`, 16 px de relleno, y el contenido reserva su altura. Un solo «Cocinar» visible a la vez.
6. Pestañas alineadas con la tarjeta y 24 px entre datos, pestañas y lista.

## Pista tras el primer intento
- Los dos fallos vienen casi seguro de la fila de datos: no caben tres con el Stepper (2 botones de 44) ni a 320 ni en la columna de 768. El vecino tapa «Más raciones» y la fila ensancha la página a 800 px. Solución: dos filas. Fila 1, rejilla `repeat(2,minmax(0,1fr))`: «30 min» y el tipo. Fila 2, a todo el ancho: «Raciones» a la izquierda y el Stepper a la derecha. Igual en escritorio.
- Quita `.rdetail{overflow-x:hidden}`: anula la barra fija. Si hace falta, `overflow-x:clip`.
- Portada a sangre sin `100vw` (mide la barra de desplazamiento): `margin-inline:calc(var(--gutter) * -1)` y `width:auto`.
- Conserva el resto: la flecha y la reserva de la barra van bien.

Medido en WebKit a 768 px: `.rhero` mide 800 px (x=0). Es `width:100%` sumado a los márgenes negativos, o esos márgenes aplicándose donde su contenedor no tiene relleno. Usa `width:auto` con `margin-inline:calc(var(--gutter) * -1)` SOLO dentro de `@media(max-width:767px)`, y fuera de ella `width:auto;margin-inline:0;max-width:100%`. Es lo único que falta: no toques nada más y termina con ESTADO: HECHO.
