# TASK-026 (P2) · Semana por hoy y Proponer semana sin repetir
FILES: prototype/src/screens/HoyScreen.tsx prototype/src/screens/HoyScreen.css prototype/src/screens/AutoMenuSheet.tsx
E2E: #hoy|[Ss]emana|menú automático|escritorio|Tareas: arrastrar|agenda|responsive
COMMIT: fix(semana): abre por hoy y la propuesta explica los huecos una sola vez
PATCH:
PRE:

Dos descuadres. Aplícalo tal cual. No leas `REGLAS-UI.md`, sin imágenes, git ni documentos. Si una prueba falla, corrige el código, nunca la aserción.
1. `HoyScreen.tsx`, función `Week` (línea 253): en móvil, la lista empieza por el día elegido. Añade `const start = week.dates.includes(TODAY) ? TODAY : week.dates[0]`, `const [picked, setPicked] = useState(start)` y `const [showPast, setShowPast] = useState(false)`; un `useEffect(() => { setPicked(start); setShowPast(false) }, [start])`. El botón de día: `onClick={() => { setPicked(d); requestAnimationFrame(() => scrollToDay(d)) }}`, `aria-pressed={d === picked}` y la clase `cx('wk-pick', d === TODAY && 'today', d === picked && 'on')`. Cada tarjeta: `className={cx('wk-col', isToday && 'today', d < picked && !showPast && 'past')}`. Encima de `wk-cols`, si `picked > week.dates[0] && !showPast`: `<button type="button" tabIndex={0} className="wk-more" onClick={() => setShowPast(true)}>Ver los días anteriores</button>`.
2. `HoyScreen.css`: `@media (max-width:899px){.wk-col.past{display:none}}`, `.wk-more{display:flex;align-items:center;justify-content:center;width:calc(100% - 2*var(--gutter));min-height:44px;margin:0 var(--gutter) var(--sp-3);border:0;border-radius:999px;background:var(--surface);color:var(--accent);font:650 15px var(--text)}`, `@media (min-width:900px){.wk-more{display:none}}`, y `.wk-pick.on:not(.today){box-shadow:inset 0 0 0 2px var(--accent)}`. Busca antes con grep que `.wk-more` no exista.
3. `AutoMenuSheet.tsx`: los huecos con el mismo motivo se agrupan. Sustituye el contenido del bloque `hasGaps` por un grupo por motivo: `[...new Set(result.gaps.map((g) => g.reason))]`; por cada motivo, `<ListRow key={reason} title={reason} subtitle={result.gaps.filter((g) => g.reason === reason).map((g) => \`${dayLabel(g.date)} (${g.slot === 'comida' ? 'comida' : 'cena'})\`).join(', ')} />`.
4. Cuando no hay propuestas y sí huecos y `!allowRepeat`, la acción principal no es «Cerrar»: `onConfirm={n === 0 && hasGaps && !allowRepeat ? () => setAllowRepeat(true) : aplicar}` y `confirmLabel={busy ? 'Añadiendo…' : n > 0 ? \`Añadir ${n}\` : hasGaps && !allowRepeat ? 'Permitir repetir platos' : 'Cerrar'}`.
Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 4 líneas y la última debe ser exactamente:
ESTADO: HECHO
