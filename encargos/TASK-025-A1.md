# TASK-025 (A1) · Ajustes por secciones

Archivos: `prototype/src/screens/AjustesScreen.tsx` (léelo entero), `prototype/src/screens/AjustesScreen.css` (nuevo).

Hoy todo va seguido en una sola página. Pasa a ser un índice con subpáginas; no cambies el contenido ni la lógica de cada bloque, solo dónde se pinta.

Secciones (id, título, subtítulo, qué contiene):
- `apariencia` «Apariencia», «Tema, modo claro u oscuro» → `<LookPicker />`
- `cuenta` «Cuenta», el correo de la sesión → el bloque «Cuenta» actual
- `hogar` «Hogar y personas», «Miembros, invitaciones y solicitudes» → `<HouseholdSection />` (solo si `HOUSEHOLD.real`)
- `comensales` «Comensales», «Alergias, dietas y gustos» → el bloque «Comensales»
- `datos` «Sincronización y datos», «Estado y almacenamiento» → los bloques de sincronización, almacenamiento y restablecer
- `acerca` «Acerca de», «Versión y actualizaciones» → los bloques de versión, actualización y los de pruebas (simular conflicto)

Navegación: `#ajustes` muestra el índice; `#ajustes/<id>`, la sección. `#ajustes/perfil/<id>` sigue igual y su «volver» va a `ajustes/comensales`. Guarda la sección leyendo el hash y escuchando `hashchange`, como ya hace `profileFromHash`. Un id desconocido muestra el índice.

Índice en móvil: `<GroupedSection area="ajustes">` con un `ListRow link` por sección (`leading` con `<Icon>`: apariencia `pencil`, cuenta `person`, hogar `list`, comensales `fork`, datos `cloud`, acerca `book`). La subpágina lleva `LargeTitleHeader title={título} leading={<HeaderButton label="Ajustes" hidden={{ before: 'Volver a' }} onClick={() => { location.hash = 'ajustes' }} back />}`.
En escritorio (≥ 900 px): dos columnas `.aj` (menú `nav` a la izquierda de 280 px, contenido a la derecha); el menú siempre visible, con `aria-current="page"` en la sección abierta y sin botón de volver; `#ajustes` sin sección muestra «Apariencia» en la derecha.
Para no duplicar el DOM según el ancho, pinta siempre `<div className="aj" data-section={section ?? ''}><nav className="aj-menu">…</nav><div className="aj-body">…</div></div>` y con CSS en móvil: `.aj[data-section=""] .aj-body{display:none}` y `.aj:not([data-section=""]) .aj-menu{display:none}`. En `.aj-body`, si no hay sección, pinta Apariencia.
Los conflictos (`Banner` de `s.sync.conflicts`) se quedan arriba siempre, fuera de `.aj`.

CSS: `.aj-menu .row[aria-current]`… si `ListRow` no admite `aria-current`, usa en el menú `<button className="aj-item" aria-current=…>` con icono, `<b>` y `<small>`: fila de 60 px, `gap` 12 px, fondo `var(--surface)`, separador `var(--sep)`, primera y última con esquinas `var(--radius)`; la actual con `background:var(--tint-bg)` y `color:var(--accent)`.

Algunas e2e abren Ajustes y buscan botones: se adaptan después, no las toques.
Comprueba con `npm --prefix prototype run check`. Si una prueba falla, corrige el código, nunca la aserción. Resume en 4 líneas.
