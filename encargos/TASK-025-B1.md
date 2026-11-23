# TASK-025 (B1) · Un ingrediente en cucharadas y mililitros es el mismo

Archivo: `prototype/src/core/shopping.ts` (lee solo líneas 1-150) y su prueba `prototype/src/core/shopping.test.ts` (añade al final; no leas lo demás entero).

Fallo: si una receta pide «Aceite de oliva, 2 cucharadas» y otra «Aceite de oliva, 100 ml», la compra prevista crea dos artículos con el mismo nombre.
Cambio: tras acumular en `map` y antes de calcular `nameBaseUnits`, para cada nombre que tenga a la vez la unidad `ml` y `cucharada`, suma las cucharadas al de `ml` (1 cucharada = 15 ml), une los motivos y marcas que tenga el acumulador, y borra el de cucharadas. Igual si hay `g` y `kg` ya se unifican solos: no los toques. Si un nombre solo tiene cucharadas, queda como está.
Prueba: dos comidas, una con 2 cucharadas y otra con 100 ml de «Aceite de oliva» → una sola necesidad de 130 ml y sin aviso de unidades incompatibles.

Comprueba con `npm --prefix prototype run check`. Si una prueba del encargo falla, corrige el código, nunca la aserción. Resume en 2 líneas.
