# Patrones de interfaz · v2 (17-11-2026)

Referencias del usuario (Pinterest, 17-11-2026) adaptadas a «Mesa de casa». **Paleta, tipografía y tokens no cambian** (`src/styles/tokens.css`): solo estructura y componentes. Usa siempre variables (`var(--accent)`, `var(--surface)`…), nunca colores sueltos.

## Reglas comunes
- **Jerarquía, no formulario.** Prohibido «Etiqueta: valor» en tarjetas y filas. Orden: nombre (mayor peso) → dato decisivo (hora, tiempo, responsable) → metadatos con icono en una línea (`⏱ 20 min · 4 raciones`) → descripción atenuada en 2 líneas como máximo → miniatura a un lado → acción pegada al objeto. Cada icono que sustituye a una etiqueta lleva su nombre accesible (`aria-label` o `.sr-only`).
- **Sin foto → ilustración por tipo** (`RecipeArt`): icono SVG del tipo de plato sobre fondo `var(--fill)`. Nunca un hueco vacío.
- **Acciones inferiores:** secundaria con contorno a la izquierda y principal rellena (`var(--accent)`) a la derecha, en forma de píldora, con 44 px de alto como mínimo, fijas abajo dentro de la hoja y con `env(safe-area-inset-bottom)`.
- Textos en español de España. Objetivos ≥ 44 px, foco visible y `prefers-reduced-motion`.

## Componentes nuevos (`src/ui/`)
| Componente | Qué es |
| --- | --- |
| `Chip` / `ChipBar` | Píldora de filtro; la barra se desplaza en horizontal sin barra visible. Seleccionado: fondo `var(--accent)` y texto `var(--accent-fg)`, con `aria-pressed`. |
| `TokenChip` | Píldora con «×» para quitar (`aria-label="Quitar …"`) y una variante «+ Añadir». Sirve para ingredientes, alergias y gustos. |
| `StatTile` | Tesela con icono, etiqueta atenuada pequeña y valor en negrita (Tiempo, Raciones, Para quién). |
| `Stepper` | − valor + para raciones y comensales; botones de 44 px y `aria-live` en el valor. |
| `BottomActions` | Par de botones inferior (secundario y principal). |
| `RecipeArt` | Ilustración SVG por tipo: sopa, ensalada, arroz, pasta, legumbres, huevo, carne, pescado, verdura, postre, otro. |
| `RecipeCard` | Fila de catálogo: a la izquierda, nombre, metadatos con icono y avisos de alérgeno; a la derecha, miniatura de 72 px con el botón «Añadir» montado sobre su borde inferior. |

## Pantallas
- **Recetas (catálogo):** búsqueda arriba; `ChipBar` con Todas, Comida, Cena, Postre, «< 30 min» y «Sin alérgenos de casa»; carrusel «Recientes» con tarjetas grandes con foto o `RecipeArt`, nombre y tiempo; lista de `RecipeCard`.
- **Detalle de receta (hoja):** foto o `RecipeArt` grande arriba con botones redondos de cerrar y editar; la hoja se superpone con el nombre, una fila de `StatTile` (tiempo, raciones con `Stepper`, alérgenos) y un `SegmentedControl` con Ingredientes y Pasos. Los ingredientes son una lista con cantidad a la derecha y casilla. Abajo, `BottomActions`: «Añadir a la compra» y «Cocinar».
- **Modo cocina:** paso actual destacado en una tarjeta elevada y con letra grande; pasos anteriores y siguientes atenuados. Si el paso menciona «N min», muestra el botón «Iniciar temporizador (N min)». Arriba, una tira con los temporizadores activos (nombre y cuenta atrás).
- **Comida (hoja):** rejilla de teselas con plato, postre y comensales (se quitan con «×» y se añaden con «+»), y `BottomActions`: «Cambiar» y «Guardar».
- **Hoy y Semana:** las tarjetas de comida y tarea siguen la regla de jerarquía. La franja y la hora van como dato decisivo en `var(--terra)`.
