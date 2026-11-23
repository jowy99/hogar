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
