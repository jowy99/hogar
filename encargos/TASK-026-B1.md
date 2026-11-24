# TASK-026 (B1) · Botón + en la cabecera
FILES: prototype/src/ui/LargeTitleHeader/LargeTitleHeader.tsx prototype/src/ui/LargeTitleHeader/LargeTitleHeader.css prototype/src/ui/HomeButton/HomeButton.css prototype/src/ui/QuickAdd/QuickAdd.css prototype/src/ui/QuickAdd/QuickAdd.tsx prototype/src/ui/index.ts prototype/src/screens/HoyScreen.tsx prototype/src/screens/TareasScreen.tsx prototype/src/screens/CompraScreen.tsx prototype/src/screens/RecetasScreen.tsx prototype/src/themes/estilos.css
E2E: responsive|teclado|offline|[Cc]ompra|crear y editar|#hoy|#tareas|#recetas|escritorio|editar una
COMMIT: feat(cabecera): botón de añadir junto al avatar en móvil
PATCH:
PRE:

Decisión del usuario: en móvil, el botón + deja de flotar y pasa a la cabecera, a la izquierda del avatar. Cópialo tal cual. No leas `REGLAS-UI.md`, sin git ni documentos. Criterios: orden de foco igual al visual (WCAG 2.4.3), 44 px, HIG (la barra es para navegar). No cambies nombres accesibles.
1. `LargeTitleHeader.tsx`: propiedad nueva `add?: { label: string; onClick: () => void }`. Dentro de `.acts`, entre `{actions}` y `<HomeButton />`: `{add && <button type="button" tabIndex={0} className="addbtn" aria-label={add.label} onClick={add.onClick}><Icon name="plus" /></button>}`. Importa `Icon`.
2. `LargeTitleHeader.css`: `.ios-nav .acts{gap:4px}` pasa a `gap:var(--sp-2)` y añade, tras esa regla: `.addbtn{display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:var(--accent);color:var(--accent-fg);background-clip:content-box;padding:4px;box-sizing:border-box}.addbtn svg{width:20px;height:20px;stroke-width:2.4}.addbtn:active{opacity:.8}.addbtn:focus-visible{outline:2px solid var(--accent);outline-offset:2px}` y `@media (min-width:900px){.addbtn{display:none}}`.
3. `HomeButton.css`: para que el + sea la única acción rellena, en móvil el avatar es neutro: `.homebtn .home-av{background:var(--surface);color:var(--fg)}` (solo dentro de `.homebtn`; el de escritorio no cambia).
4. Pantallas: quita `<QuickAction … />` y su import, y pasa `add` a `LargeTitleHeader`: Hoy `add={canEdit ? { label: 'Añadir tarea', onClick: () => setSheet(true) } : undefined}`; Tareas `add={canEdit && view === 'pendientes' ? { label: 'Añadir tarea', onClick: () => setSheet(true) } : undefined}`; Compra `add={{ label: 'Añadir artículo', onClick: () => setSheet(true) }}`; Recetas (solo la cabecera del catálogo) `add={{ label: 'Añadir receta', onClick: () => setCreating(true) }}`. No toques `actions`.
5. `HoyScreen.tsx`: en `display`, borra la rama de `dinner` (ya no hay estilo «revista»): tras `'postal'`, queda `dayLabel(TODAY).split(' ')[0]`. Quita `dinner` si sobra.
6. `estilos.css`: en las dos reglas `.content:has(.qadd) …` cambia `.qadd` por `.addbtn`.
7. `QuickAdd.css` y `QuickAdd.tsx` quedan vacíos de uso: deja `QuickAdd.css` con un solo comentario `/* Sin uso: el botón de añadir vive en LargeTitleHeader. */`, `QuickAdd.tsx` con `export {}` y quita su línea de `ui/index.ts`. El director los borra después.
Capturas (ábrelas): `npm --prefix prototype run capturas -- hoy movil costa claro` y `npm --prefix prototype run capturas -- tareas mini citrico oscuro`. Después `npm --prefix prototype run check`.
Aceptación: ningún `.qadd` en `src`; el + mide 44 px; sin TÁCTIL ni DESBORDE.
Tu respuesta final es un mensaje de 4 líneas y la última debe ser exactamente:
ESTADO: HECHO
