# TASK-026 (V6C) · Zona de compra
FILES: prototype/src/screens/CompraScreen.tsx prototype/src/screens/CompraScreen.css prototype/src/ui/ListRow/ListRow.tsx prototype/src/ui/ListRow/ListRow.css
E2E: #compra|[Cc]ompra|súper|persistencia sin red
COMMIT: style(compra): resumen, filas y comprado con mejor jerarquía
PATCH: TASK-026-V6B.fallido
PRE: 

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: compra, compra-plan. Archivos: solo los de FILES.

Ya hay un intento anterior aplicado en el árbol: no empieces de cero. Compara con «Cómo debe quedar», arregla lo que falle y completa lo que falte.

Fallos medidos del intento: `.toggle-aisle` (122x32) y `.plan-notice-btn` miden menos de 44 px de alto; la E2E «Compra: ordenar arrastrando» ya no reordena: busca `.compra-list .row`, `.compra-list .row .t` y arrastra la última fila sobre la primera; conserva esas clases, `drag`/`drop`/`accept` de `ListRow` y que todas las filas sean visibles. `circle-square` debe dibujar 28 px pero tener 44x44 de zona táctil (el botón mide 44; el dibujo, 28, con `::before`).

**Causa probable del arrastre roto:** antes lo comprado solo se pintaba al desplegarlo (`showPurchased && comprado.length > 0`). Ahora su `.compra-list` está siempre en el DOM, y la prueba coge como última fila una comprada, que no se arrastra. Píntalo solo cuando esté desplegado. No leas `store.ts`, `fixtures.ts` ni `model.ts`: no hacen falta.

Cómo debe quedar:
Repaso completo. Arriba, un resumen: «5 por comprar» grande, una barra de progreso fina (comprados/total, con texto accesible) y el interruptor «Por pasillos» a su derecha. El aviso del menú, en una tarjeta compacta con icono `fork`, una línea y el botón «Revisar la compra prevista» con borde. Filas de 60 px: casilla de 28 px, dibujo `<Product name>` de 32 px (si no hay, un círculo `--tint-bg` con la inicial), nombre en 17 px y la cantidad a la derecha en `--muted`. «Del menú» como etiqueta pequeña, no como segunda línea. Lo comprado, en una sección plegable al final, tachado y en `--muted`. Escritorio: dos columnas, la lista y, a la derecha, resumen y aviso. No cambies la lógica, el arrastre ni los nombres accesibles.
