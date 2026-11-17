# TASK-014 (U2) · Menú: rejilla semanal en escritorio

Actúas como **agente de frontend**. Crea `prototype/src/screens/WeekGrid.tsx` y `prototype/src/screens/WeekGrid.css`, y modifica `prototype/src/screens/MenuScreen.tsx` (solo la función `MenuScreen`). No leas otros archivos.

En móvil se queda la lista por días que ya existe. En escritorio (≥ 1100 px) se muestra en su lugar una rejilla de 7 columnas (una por día) con dos casillas por columna (Comida y Cena).

## 1. `WeekGrid.tsx`
```tsx
import type { Meal } from '../core/model'
import { dayLabel, TODAY, WEEK } from '../state/dates'
import { cx } from '../ui/cx'
import './WeekGrid.css'

export interface SlotIssue { kind: 'allergen' | 'review' | 'repeat'; text: string }

export function WeekGrid({ meals, summary, issuesFor, onOpen, onAdd }: {
  meals: Meal[]
  summary: (meal: Meal) => string            // el mismo texto «4 raciones · Sin receta…» que ya calcula MenuScreen
  issuesFor: (meal: Meal) => SlotIssue[]
  onOpen: (meal: Meal) => void
  onAdd: (date: string, slot: 'comida' | 'cena') => void
})
```
Estructura (sin estilos en línea):
```tsx
<div className="wgrid" role="list" aria-label="Menú de la semana">
  {WEEK.map((d) => {
    const isToday = d === TODAY
    const [name, num] = dayLabel(d).split(' ')          // «Miércoles 11» → ['Miércoles', '11']
    return (
      <section key={d} role="listitem" className={cx('wday', isToday && 'today')} aria-label={`${isToday ? 'Hoy, ' : ''}${dayLabel(d)}`}>
        <h3 className="wday-h"><span>{name.slice(0, 3)}</span><b>{num}</b></h3>
        {(['comida', 'cena'] as const).map((slot) => {
          const meal = meals.find((m) => m.date === d && m.slot === slot)
          const label = slot === 'comida' ? 'Comida' : 'Cena'
          if (!meal) return <button key={slot} type="button" className="wslot empty" onClick={() => onAdd(d, slot)} aria-label={`Añadir ${label.toLowerCase()} del ${dayLabel(d)}`}>+ {label}</button>
          const issues = issuesFor(meal)
          return (
            <button key={slot} type="button" className="wslot" onClick={() => onOpen(meal)}>
              <small>{label}</small>
              <b>{meal.title}</b>
              <span className="wslot-sum">{summary(meal)}</span>
              {issues.map((i, k) => <span key={k} className={cx('wslot-issue', i.kind === 'allergen' && 'strong')}>{i.text}</span>)}
            </button>
          )
        })}
      </section>
    )
  })}
</div>
```

## 2. `WeekGrid.css` (solo variables)
```css
/* Menú en escritorio: siete columnas, dos casillas por día; franja terracota del área Menú. */
.wgrid{display:none}
@media (min-width:1100px){
  .menu-list{display:none}
  .wgrid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:var(--sp-3);margin-top:var(--section-gap);align-items:start}
}
.wday{display:grid;gap:var(--sp-2);min-width:0}
.wday-h{margin:0 0 var(--sp-1);display:flex;justify-content:space-between;align-items:baseline;font:650 13px/1.2 var(--text);letter-spacing:.07em;text-transform:uppercase;color:var(--muted)}
.wday-h b{font-size:17px;letter-spacing:0;color:var(--fg)}
.wday.today .wday-h,.wday.today .wday-h b{color:var(--accent)}
.wslot{display:grid;gap:2px;text-align:left;min-height:96px;align-content:start;padding:var(--sp-3);border:0;border-radius:var(--radius-sm);background:var(--surface);color:var(--fg);box-shadow:inset 3px 0 0 var(--c-menu),0 0 0 1px var(--line);min-width:0}
.wslot:hover{box-shadow:inset 3px 0 0 var(--c-menu),0 0 0 1px color-mix(in srgb,var(--line),var(--accent) 40%)}
.wday.today .wslot:not(.empty){box-shadow:inset 3px 0 0 var(--c-menu),0 0 0 2px var(--accent)}
.wslot small{font-size:11px;font-weight:650;letter-spacing:.07em;text-transform:uppercase;color:var(--muted)}
.wslot b{font-weight:600;font-size:15px;line-height:1.3;overflow-wrap:anywhere}
.wslot-sum{font-size:13px;color:var(--muted)}
.wslot-issue{font-size:13px;color:var(--warn);line-height:1.3}
.wslot-issue.strong{font-weight:600}
.wslot.empty{place-items:center;align-content:center;background:transparent;color:var(--accent);font-weight:600;font-size:14px;box-shadow:none;border:1.5px dashed var(--line)}
.wslot.empty:hover{border-color:var(--accent)}
```

## 3. `MenuScreen.tsx`
- Envuelve el bloque `{WEEK.map((d) => { … })}` en `<div className="menu-list">…</div>` y añade `area="menu"` a su `GroupedSection`.
- Extrae a una función local `summaryOf(meal: Meal): string` el cálculo de `parts` / `textoActual` que hoy está dentro del bucle (raciones o tipo, «Sin receta», «con postre», «N de M comen», sugerencias) y úsala tanto en la lista como en la rejilla. No cambies el texto que produce.
- Justo después del `div.menu-list`, añade:
```tsx
<WeekGrid
  meals={s.meals}
  summary={summaryOf}
  issuesFor={(meal) => groupIssues(byMeal.get(meal.id) ?? [], s.members)}
  onOpen={(meal) => { const r = meal.recipeId ? s.recipes.find((x) => x.id === meal.recipeId) : undefined; if (r) onOpenRecipe(r.id); else setSheet({ meal }) }}
  onAdd={(date, slot) => setSheet({ target: { date, slot } })}
/>
```
  (importa `WeekGrid` de `'./WeekGrid'`).
- El texto `<p className="hint">Mantén pulsada…` solo aplica a la lista: muévelo dentro de `div.menu-list`.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run lint 2>&1 | tail -20`.
