# TASK-026 (R1) · Fechas cortas y añadir en Semana y Recetas
FILES: prototype/src/core/weeks.ts prototype/src/core/weeks.test.ts prototype/src/ui/WeekNav/WeekNav.tsx prototype/src/ui/WeekNav/WeekNav.css prototype/src/screens/HoyScreen.tsx prototype/src/screens/HoyScreen.css prototype/src/screens/RecetasScreen.tsx prototype/src/themes/estilos.css
E2E: responsive|#hoy|#menu|#recetas|[Ss]emana|crear y editar|catálogo y detalle|receta
COMMIT: fix(semana): fechas cortas en una línea y añadir en cada día
PATCH:
PRE:

Quejas del usuario: la fecha parte la barra en dos filas y «Añadir» sigue gigante bajo el título de Semana. Cópialo. No leas `REGLAS-UI.md`, sin imágenes, git ni documentos.
1. `weeks.ts`, `weekRangeLabel`: meses cortos y sin año. Cuerpo: `const [, m1, d1] = monday.split('-').map(Number)`, `const [, m2, d2] = addDaysIso(monday, 6).split('-').map(Number)`, `const mes = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic']`, `return m1 === m2 ? \`${d1} – ${d2} ${mes[m1 - 1]}\` : \`${d1} ${mes[m1 - 1]} – ${d2} ${mes[m2 - 1]}\``. En `weeks.test.ts` cambia solo los tres resultados y sus títulos: `9 – 15 nov`, `30 nov – 6 dic`, `29 dic – 4 ene`.
2. `WeekNav.tsx`, el `<nav>` queda:
```tsx
    <nav className="wnav" aria-label="Cambiar de semana">
      <span className="wnav-label" aria-live="polite">{week.label}</span>
      {!week.isCurrent && <button type="button" tabIndex={0} className="wnav-today" aria-label="Ir a hoy" onClick={thisWeek}>Hoy</button>}
      <span className="wnav-pair">
        <button type="button" tabIndex={0} className="wnav-btn" onClick={prevWeek} aria-label="Semana anterior"><Icon name="chev" className="flip" /></button>
        <button type="button" tabIndex={0} className="wnav-btn" onClick={nextWeek} aria-label="Semana siguiente"><Icon name="chev" /></button>
      </span>
    </nav>
```
3. `WeekNav.css`, entero:
```css
/* Semana: fechas a la izquierda y flechas juntas a la derecha, siempre en una línea. */
.wnav{display:flex;align-items:center;gap:var(--sp-2);margin:var(--sp-4) var(--gutter) 0}
.wnav-label{flex:1;min-width:0;font:700 20px/1.2 var(--display);letter-spacing:-.02em;white-space:nowrap;font-variant-numeric:tabular-nums}
.wnav-pair{display:flex;flex:none;border-radius:999px;background:var(--surface)}
.wnav-btn{width:44px;height:44px;border:0;border-radius:50%;background:none;color:var(--fg);display:grid;place-items:center;padding:0}
.wnav-btn:active{background:var(--press)}
.wnav-btn svg{width:18px;height:18px}
.wnav .flip{transform:scaleX(-1)}
.wnav-today{flex:none;min-height:44px;padding:0 var(--sp-4);border:0;border-radius:999px;background:var(--tint-bg);color:var(--accent);font:600 16px var(--text)}
@media (max-width:359px){.wnav-label{font-size:17px}.wnav-today{padding:0 12px}}
@media (min-width:900px){.wnav{justify-content:flex-start;gap:var(--sp-3)}.wnav-label{flex:none}}
```
4. `HoyScreen.tsx`: en `HoyScreen`, `const [day, setDay] = useState(TODAY)` y `const add = (d: string) => { setDay(d); setSheet(true) }`. El `HeaderButton` y el `onAdd` de `Today` usan `() => add(TODAY)`; `NewTaskSheet` usa `defaultDate={day}`. `Week` recibe `onAdd={canEdit ? add : undefined}` (tipo `onAdd?: (d: string) => void`) y, dentro de `<header className="wk-col-head">`, al final: `{onAdd && <button type="button" tabIndex={0} className="wk-add" aria-label={`Añadir tarea, ${dayLabel(d)}`} onClick={() => onAdd(d)}><Icon name="plus" /></button>}`.
5. `HoyScreen.css`, al final:
```css
.wk-col-head{position:relative;padding-right:52px}
.wk-add{position:absolute;right:0;top:50%;translate:0 -50%;display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:none;color:var(--accent)}
.wk-add::before{content:"";position:absolute;inset:7px;border-radius:50%;background:var(--tint-bg)}
.wk-add svg{position:relative;width:16px;height:16px;stroke-width:2.6}
.wk-add:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
@media (max-width:899px){.hoy:not(.is-today) .large-acts{display:none}}
@media (min-width:900px){.wk-col-head{padding-right:0}.wk-add{display:none}}
```
   Si tras esto el margen derecho del + no coincide con el de las filas del día, ajusta solo `right`.
6. `RecetasScreen.tsx`, entre el cierre de `rfilters` y `<div className="rlist">`: `<div className="group radd"><button type="button" tabIndex={0} className="ask-add" onClick={() => setCreating(true)}><i aria-hidden="true"><Icon name="plus" /></i>Añadir receta</button></div>`. En `estilos.css`, al final: `.radd{margin:0 var(--gutter) var(--sp-3)}.radd .ask-add{border-bottom:0}@media (min-width:900px){.radd{display:none}}`.
Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 3 líneas y la última debe ser exactamente:
ESTADO: HECHO
