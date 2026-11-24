# TASK-026 (A3) · Apariencia: nueve acentos y títulos con remates
FILES: prototype/src/screens/LookPicker.tsx prototype/src/screens/LookPicker.css prototype/src/state/look.ts prototype/public/theme.js
E2E: aspecto|#ajustes|teclado|responsive
COMMIT: feat(apariencia): nueve acentos, con o sin paisaje, y títulos con remates opcionales
PATCH:
PRE:

Los nueve temas comparten ya la misma base; cada uno pone su color y cuatro formas de presentarlo sobran. Aplícalo tal cual. No leas `REGLAS-UI.md`, sin git ni documentos. Las pruebas E2E buscan los temas por su nombre (Costa, Bosque…): no cambies los nombres ni el `name="aspecto"` de los botones de opción.
1. `state/look.ts`: añade `export type Titles = 'sans' | 'serif'`, la clave `const TITLES_KEY = 'titulos'`, `let titles: Titles = read(TITLES_KEY) === 'serif' ? 'serif' : 'sans'`, en `apply()` `if (titles === 'serif') d.dataset.type = 'serif'; else delete d.dataset.type`, y exporta `useTitles` (con `useSyncExternalStore`, igual que `useMode`) y `setTitles(t: Titles)`, que guarda (`null` si es `'sans'`) y llama a `apply()`.
2. `public/theme.js`: dentro del `try`, `if (localStorage.getItem('titulos') === 'serif') d.dataset.type = 'serif'`.
3. `LookPicker.tsx`: en vez de tres grupos, dos: `const GROUPS = [{ label: 'Con paisaje en Hoy', looks: LOOKS.filter((l) => l.skin === 'postal') }, { label: 'Sin paisaje', looks: LOOKS.filter((l) => l.skin !== 'postal') }]`, con el mismo `fieldset`, `legend`, `label` e `input` de antes. La muestra: `className={cx('lookp-sw', l.skin === 'postal' ? 'sw-postal' : 'sw-color')}` (importa `cx` de `../ui/cx`). Tras el `SegmentedControl` de modo añade `<div className="group lookp-more"><label className="frow"><span>Títulos con remates</span><input type="checkbox" checked={titles === 'serif'} onChange={(e) => setTitles(e.target.checked ? 'serif' : 'sans')} /></label></div>`. Borra `SKIN` y los imports que sobren.
4. `LookPicker.css`: borra las reglas de `.sw-mosaico` y `.sw-revista` y añade `.sw-color{background:color-mix(in srgb,var(--a) 14%,var(--surface))}.sw-color i:nth-child(1){width:32px;height:32px;border-radius:50%;background:var(--a);left:50%;top:50%;translate:-50% -50%}.sw-color i:nth-child(n+2){display:none}` y `.lookp-more{margin-top:var(--sp-4)}.lookp-more .frow{border-bottom:0!important}`.
Captura final (ábrela): `npm --prefix prototype run capturas -- ajustes portatil costa claro`. Después `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 4 líneas y la última debe ser exactamente:
ESTADO: HECHO
