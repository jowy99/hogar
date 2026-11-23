# TASK-026 (V6) · Zona de compra

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vista(s) de captura: compra, compra-plan. Archivos: `prototype/src/screens/CompraScreen.tsx`, `prototype/src/screens/CompraScreen.css`.

Repaso completo. Arriba, un resumen: «5 por comprar» grande, una barra de progreso fina (comprados/total, con texto accesible) y el interruptor «Por pasillos» a su derecha. El aviso del menú, en una tarjeta compacta con icono `fork`, una línea y el botón «Revisar la compra prevista» con borde. Filas de 60 px: casilla de 28 px, dibujo `<Product name>` de 32 px (si no hay, un círculo `--tint-bg` con la inicial), nombre en 17 px y la cantidad a la derecha en `--muted`. «Del menú» como etiqueta pequeña, no como segunda línea. Lo comprado, en una sección plegable al final, tachado y en `--muted`. Escritorio: dos columnas, la lista y, a la derecha, resumen y aviso. No cambies la lógica, el arrastre ni los nombres accesibles.
