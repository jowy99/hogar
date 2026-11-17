# TASK-007 (P3) · Revisar y aplicar el plan de limpieza en la app (REQ-14, AC-14)

Actúas como **agente de frontend**. Crea `prototype/src/state/cleaningPlan.ts` y `prototype/src/screens/PlannerSheet.tsx`, y haz **un único cambio pequeño** en `prototype/src/screens/RutinasView.tsx` (punto 3). No leas otros archivos: lo que necesitas está aquí.

## Lo que ya existe
```ts
// '../state/store'
useStore(): AppState                 // { members: {id,name,role}[], tasks: Task[], events: CalendarEvent[], routines, swaps, ... }
routineTurns(s: AppState, from: string, to: string): { routine: Routine; occurrence: Occurrence }[]
addTask(input: { title: string; date: string; time?: string; durationMin?: number; assigneeId: string }): Promise<void>
updateTask(t: Task, patch: Partial<Task>): Promise<void>
// '../state/dates'
WEEK: string[]   // 7 fechas 'YYYY-MM-DD' de la semana actual, de lunes a domingo
dayLabel(date: string): string
// '../core/planner'
plan(req: PlannerRequest, names: Record<string,string>, previous?: { occurrenceId: string; accountId: string; start: string }[]): { proposals: { occurrenceId; accountId; start; end; reason; revision }[]; unassigned: { occurrenceId; reason }[] }
// '../core/plannerInput'
buildPlannerRequest({ weekStart, timeZone, memberIds, events, tasks, turns, dayStart?, dayEnd? }): PlannerRequest
toIso(date, time): string;  fromIso(iso): { date; time }
// '../ui'
Sheet({ open, title, onCancel, onConfirm?, confirmLabel?, children })
GroupedSection({ header, children })   ListRow({ title, subtitle?, trailing? })   TextButton
```

## 1. `state/cleaningPlan.ts`
```ts
export interface PlanItem { occurrenceId: string; title: string; date: string; time: string; durationMin: number; accountId: string; name: string; reason: string; kept: boolean }
export interface PlanGap { occurrenceId: string; title: string; date: string; reason: string }
export function cleaningPlan(s: AppState): { items: PlanItem[]; gaps: PlanGap[] }
export async function applyCleaningPlan(s: AppState, items: PlanItem[]): Promise<void>
```
- `turns = routineTurns(s, WEEK[0], WEEK[6])`.
- **Plan anterior**: para cada turno, la tarea de `s.tasks` con el mismo `title` que la rutina, la misma `date` y con `time` → `{ occurrenceId, accountId: task.assigneeId, start: toIso(task.date, task.time) }`.
- **Tareas que ocupan**: pasa a `buildPlannerRequest` las `s.tasks` **excepto** esas tareas del plan anterior (si no, se bloquean a sí mismas).
- `names` = `{ [m.id]: m.name }`; `timeZone: 'Europe/Madrid'`; `memberIds` = ids de `s.members`.
- Cada propuesta → `PlanItem` con `title` de la rutina, `date`/`time` de `fromIso(start)`, `durationMin` de la rutina, `name` del miembro y `kept = reason === 'Se mantiene el plan anterior'`. Cada `unassigned` → `PlanGap` con `title` y `date` de su turno.
- `applyCleaningPlan`: para cada item **no** `kept`, si existe la tarea del plan anterior para su turno → `updateTask(t, { time, assigneeId: accountId, durationMin })`; si no → `addTask({ title, date, time, durationMin, assigneeId: accountId })`. Hazlo en orden con `await`.

## 2. `screens/PlannerSheet.tsx`
`export function PlannerSheet({ open, onClose }: { open: boolean; onClose: () => void })`
- Calcula `cleaningPlan(useStore())` solo cuando `open` (usa `useMemo` con `[open, s]`).
- `<Sheet open={open} title="Plan de limpieza" onCancel={onClose} onConfirm={aplicar} confirmLabel="Aplicar">`.
- Arriba, un `<p className="hint">` con el texto: «Calculado en este dispositivo con los huecos libres de cada persona. Revísalo antes de aplicarlo.»
- Una `GroupedSection` por día (cabecera `dayLabel(date)`) con un `ListRow` por item: `title` = título de la tarea, `subtitle` = `` `${time} · ${durationMin} min · ${reason}` ``, `trailing` = `<span className="av" aria-label={`Responsable ${name}`}>{name[0]}</span>`.
- Si hay huecos: `GroupedSection header="No caben"` con `ListRow title={title} subtitle={`${dayLabel(date)} · ${reason}`}`.
- Si no hay items ni huecos: `<p className="hint">No hay turnos que planificar esta semana.</p>`.
- `aplicar`: si no hay items, cierra; si los hay, `await applyCleaningPlan(s, items)` y `onClose()`. Mientras aplica, desactiva el botón con un estado `busy` (si `busy`, no hagas nada).
- Si todos los items son `kept`, el texto de confirmación es «Listo».

## 3. Cambio en `RutinasView.tsx`
Añade `import { PlannerSheet } from './PlannerSheet'`, un estado `const [planOpen, setPlanOpen] = useState(false)` y, como **primer hijo** del fragmento `<>` que devuelve el componente, este bloque:
```tsx
<div className="toolbar-actions"><TextButton onClick={() => setPlanOpen(true)}>Proponer horarios</TextButton></div>
<PlannerSheet open={planOpen} onClose={() => setPlanOpen(false)} />
```
(`TextButton` ya está importado en ese archivo.) Lee solo las líneas 1-15 y la línea del `return (` para colocarlo. Si `TextButton` no acepta `children`, mira su firma en `prototype/src/ui/TextButton/TextButton.tsx` y adáptate.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): tipos con `npm --prefix prototype run build 2>&1 | tail -20`; pruebas con `npm --prefix prototype test -- src/core 2>&1 | tail -30`. Repite hasta que pasen.
