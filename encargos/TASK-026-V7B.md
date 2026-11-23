# TASK-026 (V7B) · Pantalla de receta
FILES: prototype/src/screens/RecetasScreen.tsx prototype/src/screens/RecetasScreen.css prototype/src/ui/BottomActions/BottomActions.css prototype/src/ui/ListRow/ListRow.tsx prototype/src/ui/ListRow/ListRow.css
E2E: detalle-receta|catálogo y detalle|modo cocina|persistencia sin red|editar una receta|#recetas
COMMIT: style(recetas): portada, acciones y contenido de la receta
PATCH: V7
PRE: 

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: receta. Archivos: solo los de FILES.

Ya hay un intento anterior aplicado en el árbol: no empieces de cero. Compara con «Cómo debe quedar», arregla lo que falle y completa lo que falte.

Fallos medidos del intento: el texto «Raciones» debe ser visible (`getByText('Raciones').first()`), no `vh`; los botones del `Stepper` miden 37x37 y deben medir 44; las casillas cuadradas, 44 de zona táctil (`squareCheck` de `ListRow` ya existe); la E2E busca `.large h2` y `.gallery img` con la foto subida: conserva esas clases (`.gallery` además de la nueva). Deja un solo botón llamado «Cocinar» visible a la vez.

Cómo debe quedar (`RecipeDetail`):
Cabecera: portada a todo el ancho (240 px en móvil) con la foto o un `<Plate>` grande sobre `--tint-bg`; encima, a la izquierda, un botón redondo de 44 px para volver (icono `chev` girado, mismo nombre accesible) y a la derecha otro redondo para «Editar receta» (icono `pencil`). En móvil no debe verse la fila «‹ Recetas» ni el botón Editar ancho: ocúltalos con CSS solo en esta pantalla. Debajo, nombre de la receta, fila de tres datos (minutos, raciones con su `Stepper`, tipo) separados por líneas `--sep`; pestañas Ingredientes y Pasos; ingredientes con casilla de 28 px y cantidad a la derecha; pasos numerados con número en círculo. Fotos: miniaturas de 88 px y una celda «Añadir foto» del mismo tamaño con borde discontinuo. La barra «Cocinar» fija: fondo `--bg`, 16 px de relleno, y el contenido reserva su altura para que nada quede pegado ni tapado. Escritorio: portada a la izquierda (5/12) y contenido a la derecha.

## Pista tras el primer intento (léela antes de tocar nada)
- **Modo cocina:** no encuentra «Siguiente» porque `RecetasScreen.css` redefine `.bactions{display:none}` y también `.bact`, para toda la app, y el modo cocina usa esa barra. Borra del CSS de recetas TODAS las reglas `.bactions` y `.bact`; si hay que ocultar la barra en escritorio, usa la regla que había: `body:has(.rdetail) .bactions{display:none}` dentro de `@media (min-width:900px)`.
- **Has borrado estilos que no eran tuyos:** recupera tal cual los de la lista y el buscador (`.rsearch*`, `.rlist*`, `.stepper`, `.steps*`, `.kv`, `.servings`, `.photo.thumb`, `.statrow*`, `.rstep-n`). Están en `encargos/ref/RecetasScreen.antes.css`. No redefinas `.large h2` ni `.hint` sueltos: acótalos a `.rdetail`.
- **«crear y editar una receta»** fallaba por el pie de los popups, no por ti: ya está arreglado.
