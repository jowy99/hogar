# Reglas para encargos visuales (léelas enteras)

Lee además, en este orden: `/Users/sagittarius/.claude/skills/ui-spacing/SKILL.md` y `/Users/sagittarius/.claude/skills/frontend-director/references/visual-audit.md`. Son obligatorias. El tipo de tarea es «C. Ajuste»: no propongas direcciones ni pidas aprobación.

## Método (no te lo saltes)
1. `npm --prefix prototype run capturas -- <vista> movil costa claro` y **abre la imagen con Read: puedes ver imágenes**. Escribe en 3 líneas qué está mal.
2. Cambia el código. Solo los archivos del encargo.
3. Repite la captura en: `movil costa claro`, `movil oceano oscuro`, `mini azafran claro`, `pc bosque oscuro`. Abre como máximo dos imágenes por vuelta (`mini` y `pc` primero). Los avisos APRETADO y RECORTADO son siempre fallos tuyos. Corrige todo aviso CONTRASTE, DESBORDE, PEGADOS o TÁCTIL que sea de tu vista y lo que se vea mal. Máximo 2 vueltas.
4. `npm --prefix prototype run check`. Si una prueba falla, corrige el código, nunca la aserción. No cambies nombres accesibles (`aria-label`, textos de botones): hay pruebas E2E.

## Órdenes permitidas (tal cual, desde la raíz, sin `cd`, tuberías ni `2>&1`)
`npm --prefix prototype run capturas -- <vista> <tamaño> <tema> <modo>` y `npm --prefix prototype run check`. Cualquier otra forma se rechaza.

## Prohibido
- Arrancar servidores (`npm run dev`, `preview`): la demo YA está en 5173. Crear scripts, pruebas o documentos, también `docs/PROGRESO.md` aunque lo pida `CLAUDE.md`: lo escribe el director. Tocar archivos que no estén en la lista «Archivos» del encargo (se descartan solos).
- Abrir más de 4 imágenes en total: llenan tu contexto. No abras dos veces la misma ni los `.png` antiguos.
- Usar git: los commits los hace el director.
- Preguntar o pedir permiso: nadie responde. Decide tú y acaba.
- Leer archivos enteros de más de 250 líneas: usa Grep y Read con offset/limit.
- Regla `vh` de clase global: oculta el elemento ENTERO. Solo en el `<span>` de la etiqueta, nunca en la fila.
- No leas `state/store.ts`, `core/fixtures.ts`, `core/model.ts` ni pruebas enteras: llenan tu contexto. Usa Grep.
- Campos con `width:100%` y relleno sin `box-sizing:border-box`: se salen y ensanchan la pantalla del móvil. Déjalos estirarse solos.
- Redefinir clases compartidas (`.bactions`, `.bact`, `.sheet-footer`, `.large`, `.hint`, `.abtn`) en el CSS de una pantalla: rompe otras. Acota con un contenedor propio (`.rdetail .x`).
- Borrar o reescribir reglas de otras partes de la pantalla (listas, buscador): edita solo las tuyas.
- Objetivos táctiles de menos de 44x44 (con Stepper y casillas incluidos): las E2E lo rechazan. `pointer-events:none` en un `::after` no amplía nada.

## Diseño
- Espacio: solo `--sp-1`…`--sp-12`. Dentro de un grupo 8-12, entre grupos 24-32, relleno de tarjeta 16-20, nunca dos bloques a menos de 8 px. El texto de una cabecera se alinea con el contenido de su tarjeta.
- Colores: solo variables (`--bg --surface --fg --muted --accent --accent-fg --tint-bg --line --sep --fill --control --warn --danger --ok --c-*`). Prohibido `#hex`, `rgb()` y `white`. Así funciona en los 9 temas, claro y oscuro.
- Una acción principal por pantalla, rellena (`--accent`). Las demás con borde o `--fill`. Nunca texto suelto como botón.
- Jerarquía: título grande, dato importante en negrita, detalle en `--muted` 14 px. Nada de «Etiqueta: valor».
- Elementos fijos abajo: fondo opaco, sombra corta hacia arriba y separados del contenido; nada se transparenta ni queda cortado detrás.
- Iconos de `ui/Icon` con 20-24 px. Platos con `<Plate kind>`. Sin emojis.
- Objetivos de 44 px. Foco visible. `prefers-reduced-motion`.
- El CSS es global: busca la clase con grep antes de crearla y usa un prefijo.
- Al terminar resume en 4 líneas: qué estaba mal, qué has cambiado, avisos que quedan y qué capturas has mirado.
- Tu última línea debe ser exactamente `ESTADO: HECHO` (o `ESTADO: INCOMPLETO` y el motivo). Sin ella el encargo no vale.
