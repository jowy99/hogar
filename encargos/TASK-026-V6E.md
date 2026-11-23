# TASK-026 (V6E) · Zona de compra, repaso completo
FILES: prototype/src/screens/CompraScreen.tsx prototype/src/screens/CompraScreen.css
E2E: #compra|[Cc]ompra|súper|persistencia sin red
COMMIT: style(compra): repaso completo de la zona de compra
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: compra, compra-plan. Archivos: solo los de FILES.

Ya está hecho y funciona: NO empieces de cero. Compara cada frase de «Cómo debe quedar» con las capturas y el código, y haz SOLO lo que falte o se vea mal. En tu resumen escribe una línea por frase: cumple / corregido.

Lo comprado solo se pinta al desplegarlo (si no, se rompe el arrastre).

En el resumen, «5» y «por comprar» van juntos a la izquierda, y «Pasillos» es un interruptor a su derecha, no un campo a todo el ancho.

Cómo debe quedar:
Repaso completo. Arriba, un resumen: «5 por comprar» grande, una barra de progreso fina (comprados/total, con texto accesible) y el interruptor «Por pasillos» a su derecha. El aviso del menú, en una tarjeta compacta con icono `fork`, una línea y el botón «Revisar la compra prevista» con borde. Filas de 60 px: casilla de 28 px, dibujo `<Product name>` de 32 px (si no hay, un círculo `--tint-bg` con la inicial), nombre en 17 px y la cantidad a la derecha en `--muted`. «Del menú» como etiqueta pequeña, no como segunda línea. Lo comprado, en una sección plegable al final, tachado y en `--muted`. Escritorio: dos columnas, la lista y, a la derecha, resumen y aviso. No cambies la lógica, el arrastre ni los nombres accesibles.
