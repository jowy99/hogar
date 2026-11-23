# TASK-026 (V11B) · Hoy › «Menú de esta semana»
FILES: prototype/src/screens/HoyScreen.tsx prototype/src/screens/HoyScreen.css prototype/scripts/capturas.mjs
E2E: #hoy|Menú: mover|comidas completas|escritorio
COMMIT: style(hoy): menú de la semana con aire y jerarquía
PATCH: 
PRE: 

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: menu-hoy. Archivos: solo los de FILES.

Primero añade en `V` de capturas: `'menu-hoy': async (p) => { await go('hoy')(p); await p.waitForTimeout(500); await p.locator('.td-week').scrollIntoViewIfNeeded() },`. Captura `menu-hoy` en `pc costa claro`, `pc bosque oscuro`, `pc azafran claro`, `movil costa claro` y `mini oceano oscuro`, y abre las imágenes.

Qué está mal (captura del usuario en escritorio): «Comida» toca la columna de hoy; los nombres de platos vecinos casi se tocan («Gazpacho andaluz Paella valenciana»); los títulos se cortan con puntos suspensivos; los «+» no están a la altura de los platos; la columna de hoy es un rectángulo gris sin redondear que no incluye su cabecera; «L 23» mezcla pesos sin jerarquía; la letra es grande y plana.

Cómo debe quedar:
- **Rejilla con aire:** 16 px de relleno en la tarjeta (24 px en escritorio), 8 px entre columnas (12 px en escritorio) y 20 px entre Comida y Cena. La columna de etiquetas mide lo que su texto más 16 px. Usa `border-collapse:separate` o rejilla CSS manteniendo la tabla accesible (`th scope`).
- **Cabecera de día en dos líneas:** letra del día de 12 px en mayúsculas, `--muted`, peso 600; debajo, el número de 18 px y peso 700. Hoy: el número dentro de un círculo de 32 px relleno con `--accent` y texto `--accent-fg`.
- **Columna de hoy:** una sola banda redondeada (`--radius-sm`) con fondo `--tint-bg`, que abarca cabecera, comida y cena, sin cortes entre filas.
- **Nombre del plato:** 14 px, peso 600, interlineado 1,3, `text-wrap:balance`, centrado, hasta 3 líneas SIN puntos suspensivos y con 4 px a cada lado para no tocar al vecino.
- **Etiquetas «Comida» y «Cena»:** 13 px, peso 600, `--muted`, centradas en vertical con el plato.
- **Platos** de 64 px en escritorio y 44 px en móvil. **Huecos:** círculo del mismo tamaño que el plato y alineado con él, borde discontinuo de 1,5 px `--control`, «+» con `<Icon name="plus">` de 20 px en `--accent`.
- **Móvil (< 700 px):** sin tabla apretada: lista de 7 días en horizontal que se desplaza (`overflow-x:auto`, `scroll-snap-type:x proximity`), cada día una columna de 112 px con su cabecera, comida y cena con plato y nombre; al abrir, hoy a la vista. Sin desborde de página a 320 px.
- Los botones conservan su `aria-label` y lo que hacen. Objetivos de 44 px o más.
- La cabecera «Menú de esta semana» alineada con el contenido de la tarjeta, no con su borde.

Repite captura y corrección hasta que no quede nada pegado, cortado ni desalineado (máximo 4 vueltas). Después `npm --prefix prototype run check`.

