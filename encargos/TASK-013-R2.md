# TASK-013 (R2) · Panel «Reparto» en Tareas (REQ-22, AC-22)

Actúas como **agente de frontend**. Crea `prototype/src/screens/FairSharePanel.tsx` y `prototype/src/screens/FairSharePanel.css`, y modifica `prototype/src/screens/TareasScreen.tsx`. No leas otros archivos (`TareasScreen.tsx` tiene 69 líneas: léelo entero).

**CSS solo con variables** (`var(--surface)`, `var(--line)`, `var(--fg)`, `var(--muted)`, `var(--accent)`, `var(--terra)`, `var(--fill)`, `var(--display)`). Texto además del color.

## Lo que ya existe
```ts
// '../core/fairShare': fairShare({ members, tasks, turns, from, to, defaultMin? }) → { people: { accountId; name; assignedMin; doneMin; pct }[]; totalMin; maxGapMin }
// '../state/store': useStore(), routineTurns(s, from, to) → { routine: { durationMin }, occurrence: { assignee, date } }[]
// '../state/dates': WEEK (7 fechas)
// '../ui': GroupedSection({ header, children })
// Task = { assigneeId; date; durationMin?; done; ... }
```

## `FairSharePanel.tsx`
`export function FairSharePanel()`:
- `const turns = routineTurns(s, WEEK[0], WEEK[6]).map((t) => ({ assignee: t.occurrence.assignee, date: t.occurrence.date, durationMin: t.routine.durationMin }))`.
- `const r = fairShare({ members: s.members, tasks: s.tasks, turns, from: WEEK[0], to: WEEK[6] })`.
- Texto inicial `<p className="hint">Minutos de tareas y turnos de esta semana. Las tareas sin duración cuentan 15 min.</p>`.
- Una lista `<ul className="share">` con un `<li>` por persona:
```tsx
<li>
  <div className="share-top"><span className="share-name">{p.name}</span><span className="share-min">{formatMin(p.assignedMin)}</span></div>
  <div className="share-bar" role="img" aria-label={`${p.name}: ${p.pct} % del total, ${formatMin(p.doneMin)} hechos`}>
    <span className="share-fill" style={{ width: `${max ? (p.assignedMin / max) * 100 : 0}%` }} />
    <span className="share-done" style={{ width: `${max ? (p.doneMin / max) * 100 : 0}%` }} />
  </div>
  <div className="share-sub">{p.pct} % · {formatMin(p.doneMin)} hechos</div>
</li>
```
  donde `max` = el mayor `assignedMin` y `formatMin(m)` = `m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ''}`.trim()`.
- Debajo, si `r.maxGapMin >= 60`: `<p className="hint">Hay {formatMin(r.maxGapMin)} de diferencia entre quien más y quien menos lleva. Puedes proponer un relevo desde Rutinas.</p>`; si no, `<p className="hint">El reparto está equilibrado esta semana.</p>`.
- Si `r.totalMin === 0`: solo `<p className="hint">No hay tareas ni turnos esta semana.</p>`.

## `FairSharePanel.css`
```css
.share{list-style:none;margin:8px 16px 0;padding:16px;display:grid;gap:16px;border-radius:16px;background:var(--surface);border:1px solid var(--line)}
.share-top{display:flex;justify-content:space-between;gap:12px;align-items:baseline}
.share-name{font:600 17px var(--display)}
.share-min{font-variant-numeric:tabular-nums;font-weight:600}
.share-bar{position:relative;height:10px;border-radius:999px;background:var(--fill);margin-top:6px;overflow:hidden}
.share-fill,.share-done{position:absolute;inset:0 auto 0 0;border-radius:inherit}
.share-fill{background:color-mix(in srgb,var(--accent) 35%,transparent)}
.share-done{background:var(--accent)}
.share-sub{font-size:14px;color:var(--muted);margin-top:4px}
```

## `TareasScreen.tsx`
1. `type View` añade `'reparto'` y la opción `{ value: 'reparto', label: 'Reparto' }` al final del `SegmentedControl`.
2. Si `view === 'reparto'`, pinta `<FairSharePanel />` (como hace con `RutinasView`).
3. **Fallo de paso:** el subtítulo dice «N pendientes» también en la vista «Hechas». Cámbialo: `rutinas` → «Turnos de esta semana»; `reparto` → «Minutos por persona»; `hechas` → `` `${count} hechas` ``; `pendientes` → `` `${count} pendientes` ``.
4. `filtered.sort(...)` ordena en el sitio: usa `[...filtered].sort(...)`.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run lint 2>&1 | tail -20`.
