# TASK-015 (W3) · Cambiar de semana en Menú, Semana, Rutinas, Reparto y plantillas

Actúas como **agente de frontend**. Crea `prototype/src/ui/WeekNav/WeekNav.tsx` y `WeekNav.css` (y su línea `export * from './WeekNav/WeekNav'` al final de `prototype/src/ui/index.ts`). Modifica SOLO las líneas indicadas de: `screens/MenuScreen.tsx`, `screens/WeekGrid.tsx`, `screens/HoyScreen.tsx`, `screens/RutinasView.tsx`, `screens/FairSharePanel.tsx`, `screens/AutoMenuSheet.tsx`, `screens/TemplateSheet.tsx` (todos en `prototype/src/`). Lee de cada archivo solo las líneas donde aparece `WEEK` (usa Grep) y su bloque.

## Lo que ya existe
```ts
// '../state/week': useWeek() → { monday, dates, label, isCurrent }; prevWeek(); nextWeek(); thisWeek()
```
Iconos del proyecto: `<Icon name="chev" />` es una flecha hacia la derecha; para la izquierda usa la clase `flip` (`.wnav .flip{transform:scaleX(-1)}`).

## 1. `WeekNav` (componente)
```tsx
export function WeekNav() // sin props: usa useWeek y sus acciones
```
```tsx
<nav className="wnav" aria-label="Cambiar de semana">
  <button type="button" className="wnav-btn" onClick={prevWeek} aria-label="Semana anterior"><Icon name="chev" className="flip" /></button>
  <span className="wnav-label" aria-live="polite">{week.label}</span>
  <button type="button" className="wnav-btn" onClick={nextWeek} aria-label="Semana siguiente"><Icon name="chev" /></button>
  {!week.isCurrent && <button type="button" className="wnav-today" onClick={thisWeek}>Esta semana</button>}
</nav>
```
CSS (solo variables):
```css
.wnav{display:flex;align-items:center;gap:var(--sp-2);margin:var(--sp-4) var(--gutter) 0;flex-wrap:wrap}
.wnav-btn{width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:var(--surface);color:var(--fg);display:grid;place-items:center;padding:0}
.wnav-btn svg{width:18px;height:18px}
.wnav .flip{transform:scaleX(-1)}
.wnav-label{min-width:12ch;text-align:center;font-weight:650;font-variant-numeric:tabular-nums}
.wnav-today{min-height:44px;padding:0 var(--sp-4);border-radius:999px;border:0;background:var(--tint-bg);color:var(--accent);font-weight:600}
```

## 2. Pantallas
En cada componente que hoy usa `WEEK`, añade `const week = useWeek()` y sustituye `WEEK` por `week.dates` (`WEEK[0]` → `week.dates[0]`, `WEEK[6]` → `week.dates[6]`). Importa `useWeek` de `'../state/week'` y quita `WEEK` del import de `'../state/dates'` cuando ya no se use.
- **`MenuScreen.tsx`**: el `eyebrow` fijo `"9 – 15 de noviembre"` → `week.label`; justo después de `LargeTitleHeader` (y antes del aviso), pinta `<WeekNav />`.
- **`WeekGrid.tsx`**: usa `useWeek()` para los días.
- **`HoyScreen.tsx`**: en la cabecera, el texto fijo `'9 – 15 de noviembre'` → `week.label`; en la función `Week`, sustituye `WEEK` y pinta `<WeekNav />` al principio de lo que devuelve. (La vista «Hoy» sigue siendo el día de hoy: no le pongas navegación.)
- **`RutinasView.tsx`**: `routineTurns(s, week.dates[0], week.dates[6])` y el bucle de días; pinta `<WeekNav />` antes del primer bloque de días (después de los avisos de relevos).
- **`FairSharePanel.tsx`**: `week.dates[0]` y `week.dates[6]`; pinta `<WeekNav />` arriba.
- **`AutoMenuSheet.tsx`**: propone para la semana que se está mirando: `weekDates: week.dates.filter((d) => d >= TODAY)`.
- **`TemplateSheet.tsx`**: guarda y aplica sobre `week.dates`.
- **No toques** `state/cleaningPlan.ts` (el plan de limpieza siempre es de la semana actual) ni las hojas de comida, tarea o evento.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run build 2>&1 | tail -20`, `npm --prefix prototype run lint 2>&1 | tail -10` y `npm --prefix prototype run e2e -- --project=chromium --reporter=line 2>&1 | tail -20`. **No relajes pruebas.**
