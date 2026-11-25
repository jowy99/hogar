# Patrones de interfaz · v5 «Aire» (24-11-2026)

**Vigente** (aprobada por el usuario). Lo de v4 y v3 vale solo donde no choque con esto.
- **Color:** base neutra común (`scripts/temas.mjs`); cada tema pone un acento y, si es Postal, el paisaje, solo en Hoy. El color fuerte queda para los platos y la acción principal. Sin cuadraditos de sección, sin color por área, sin tarjetas de colores.
- **Tarjetas:** `--surface` sobre `--bg`, sin borde ni sombra, radio 24. **Cabeceras de sección:** 20 px, negrita.
- **Botones:** uno principal relleno por pantalla, en píldora; secundarios en `--surface` o `--tint-bg` con texto de acento; rojo solo para borrar. Apple en negro y Google en blanco (`ui/BrandButton`).
- **Navegación:** cápsula de cristal (`TabBar.css`, tokens `--gl-*`): Hoy, Tareas, Chat (centro, burbuja con destello), Menú y Compra, **sin letras a la vista** (el nombre va oculto para lectores de pantalla y `title`); iconos de `NavIcon.tsx` (Solar, Phosphor y Fluent; `LICENCIAS.md`), en línea en reposo y en dos tonos la activa; lente y centro con la misma forma; Recetas va dentro de Menú con un selector. Desde 900 px, barra lateral con el Chat como una sección más (`#chat`, ⌘K); no hay campo arriba. Crear a mano: solo la fila «Añadir» de cada lista; bajo el título, en móvil, nunca un botón de añadir. Los vacíos explican qué pasa y el siguiente paso. Al bajar se compacta de 64 a 54 px sin esconder pestañas. Altura en `--tab-h`.
- **Añadir en móvil:** `LargeTitleHeader add`, círculo de acento a la izquierda del avatar, que es neutro.
- **Hojas:** un solo eje de 16 px; selectores con flecha propia; casillas como interruptor.
- **Tipografía:** Onest. Títulos con remates, opcionales en Apariencia (`data-type="serif"`).
- Nombres `hero`, `ink` y `c1`-`c5`: neutros por compatibilidad; se retiran al repasar cada pantalla.

---

# v4 (23-11-2026)

**Vigente:** nueve temas en tres estilos. Lo que sigue en «v3» vale para componentes y jerarquía; los colores, la tipografía, la navegación y los radios los fija cada tema.
- Colores: nunca a mano. `scripts/temas.mjs` genera `src/themes/temas.css` y falla si un par no cumple AA. Cada estilo se ajusta en `src/themes/estilos.css`.
- Arrastrar: `useDragZone`, siempre con alternativa sin arrastrar. Táctil: solo con asidero.
- Botones: `tabIndex={0}`, porque Safari los salta con Tab.
- Clases globales: `grep` antes de crear una (`.today` chocó con el Menú).

---

# v3 (17-11-2026)

**Dirección aprobada: «Mezcla»** (bocetos comparados con el usuario el 17-11-2026). Personalidad y paleta de «Despensa», tipografía de «Cuaderno» y marcas de color por área de «Imanes de nevera». Tokens en `src/styles/tokens.css`: no uses colores sueltos.

## Sistema
- **Paleta:** fondo crema `--bg`, tarjetas blancas `--surface` con borde `--line`, texto `--fg`/`--muted`. Verde botella `--accent` solo para acciones, selección y «hoy». Estados: `--warn`/`--warn-bg`, `--danger`, `--ok`.
- **Áreas:** `--c-hoy`, `--c-tareas` (pizarra), `--c-menu` (terracota), `--c-compra` (mostaza), `--c-agenda` (ciruela), `--c-recetas` (madera), `--c-ajustes`. Se usan como marca (cuadrado en la cabecera de sección, barra en la navegación, franja en las comidas), siempre junto a texto. `GroupedSection area="…"` o `style={areaStyle('…')}`.
- **Tipografía:** solo la del sistema. Títulos grandes en peso 750 con tracking −0,03 em; cabeceras de sección en versalitas de 13 px con tracking 0,07 em.
- **Espaciado:** escala de 4 px (`--sp-1`…`--sp-12`). `--gutter` es el margen lateral (16 px en móvil, 0 en escritorio porque lo da el contenedor). Entre secciones `--section-gap` (32 px); entre cabecera y tarjeta `--sp-2`; relleno de tarjeta 16 px. Las cabeceras se alinean con el borde de su tarjeta.
- **Navegación:** «Ajustes» no es una pestaña: es el botón del hogar (avatar en la cabecera móvil, tarjeta al pie de la barra lateral) con el estado de sincronización.
- **Escritorio (≥ 900 px):** acciones de cabecera en píldora (principal rellena). Hoy en 2-3 columnas; Menú en rejilla semanal (≥ 1100); listas largas en columnas (`.cols`, `.cols-2` de `screens/columns.css`).
- **Tema:** sigue al sistema; Ajustes › Apariencia fuerza claro u oscuro (`data-theme`, aplicado por `public/theme.js` antes de pintar).
- **CSS global:** antes de crear una clase, búscala (`grep`) en `src/**/*.css`; usa un prefijo del componente.

---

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
