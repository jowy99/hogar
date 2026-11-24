# TASK-026 (F3) · E2E con servidor: selector de la foto
FILES: prototype/e2e-servidor/fotos.spec.ts
E2E: persistencia sin red
COMMIT: test(fotos): selector de la galería tras el rediseño de la receta
PATCH:
PRE:

El rediseño de la receta cambió la clase de cada foto de `.photo` a `.rphoto` y esta prueba sigue buscando la antigua. Único cambio: en `prototype/e2e-servidor/fotos.spec.ts`, cada `'.gallery .photo'` (con lo que le siga dentro de la cadena) pasa a `'.gallery .rphoto'`. Ninguna otra aserción cambia. Sin git ni documentos. Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 2 líneas y la última debe ser exactamente:
ESTADO: HECHO
