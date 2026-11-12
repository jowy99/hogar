# TASK-007 (U1) · Rutinas y relevos en la app (REQ-10, AC-10)

Actúas como **agente de frontend**. Toca SOLO estos archivos:
- crea `prototype/src/screens/RutinasView.tsx`;
- crea `prototype/src/screens/SwapSheet.tsx`;
- edita `prototype/src/screens/TareasScreen.tsx`.

**Patrones obligatorios:** lee `prototype/src/screens/MealSheet.tsx`, que es corto, para la hoja, y `prototype/src/screens/SuggestionSheet.tsx` para las filas con `TextButton` en `trailing` (clase `taste-actions`) y el error con `role="alert"`. Nada de `style={...}` ni CSS nuevo. Todo el texto en español de España. No leas `store.ts`: la API está aquí.

## API (no la cambies)
- De `'../state/store'`:
  - `useStore()` (con `s.members` `{ id, name }`, `s.routines`, `s.swaps`) y `ME`;
  - `routineTurns(s, from, to)` → `{ routine, occurrence }[]`, donde `routine` es `{ id, title, durationMin, window: { from, to } | null, version, ... }` y `occurrence` es `{ date, assignee: string | null, swappedBy: string | null }`;
  - `proposeSwap(routine, date, to, compensationDate | null)`;
  - `acceptSwap(swap): Promise<string | null>` (devuelve el motivo si no se puede);
  - `rejectSwap(swap)` y `cancelSwap(swap)`.
- De `'../core/model'`: `type Routine`, `type Swap` (`{ id, occurrence: { routineId, date }, from, to, compensation: { routineId, date } | null, status, ... }`).
- De `'../state/dates'`: `WEEK` (7 fechas del lunes 9 al domingo 15) y `dayLabel(d)`, que da por ejemplo «Martes 10».
- De `'../ui'`: `Sheet`, `FormRow`, `SegmentedControl`, `GroupedSection`, `ListRow`, `TextButton`, `EmptyState`.

## 1. `RutinasView.tsx`: `export function RutinasView()`
- `const turns = routineTurns(s, WEEK[0], WEEK[6])`.
- `const name = (id: string | null) => s.members.find((m) => m.id === id)?.name ?? 'Sin asignar'`.
- **Sección «Te piden un relevo»**, solo si hay relevos con `to === ME` y `status === 'proposed'`. Cada fila:
  - `title` = `` `${título de la rutina} · ${dayLabel(occurrence.date)}` ``;
  - `subtitle` = `` `${name(from)} te lo cede` ``, más ` a cambio de tu turno del ${dayLabel(compensation.date)}` si hay compensación;
  - `trailing` con «Aceptar» y «Rechazar». «Aceptar» hace `const reason = await acceptSwap(w)` y, si devuelve texto, lo muestra como `<p className="hint form-error" role="alert">`.
- **Sección «Tus propuestas»**, solo si hay relevos con `from === ME` y `status === 'proposed'`. Cada fila:
  - `title` igual que arriba;
  - `subtitle` = `` `Esperando a ${name(to)}` ``;
  - `trailing` con «Retirar», que llama a `cancelSwap`.
- **Una `GroupedSection` por día de `WEEK`** con `header={dayLabel(d)}` y los turnos de ese día. Cada turno es un `ListRow`:
  - `title` = título de la rutina;
  - `subtitle` = nombre de quien lo tiene, o «Voluntaria, quien pueda» si `assignee` es `null`; más ` · cubre a ${name(swappedBy)}` si `swappedBy`; más ` · ${window.from}–${window.to}` si hay ventana;
  - si `assignee === ME`: `swipeActions={[{ label: 'Ceder', tone: 'ok', onSelect: abrir }]}` y `menuItems={[{ label: 'Ceder turno', icon: 'arrow', onSelect: abrir }]}`, donde `abrir` guarda `{ routine, date }` en el estado y abre la hoja.
  - Si el día no tiene turnos, no pintes la sección.
- Al final, `<p className="hint">` con «Ceder un turno no deja deuda. Un intercambio cambia dos turnos concretos y necesita que la otra persona acepte.»
- Renderiza `<SwapSheet open={!!sel} routine={sel?.routine} date={sel?.date} onClose={() => setSel(null)} />`.

## 2. `SwapSheet.tsx`
`export function SwapSheet({ open, routine, date, onClose }: { open: boolean; routine?: Routine; date?: string; onClose: () => void })`

- Hoja «Ceder turno», con `confirmLabel="Proponer relevo"`.
- Arriba, un `<p className="hint">` con `` `${routine.title} · ${dayLabel(date)}` ``.
- En un `<div className="group">`:
  - `FormRow` «A quién», un `select` con los miembros menos `ME`;
  - debajo, un `SegmentedControl` con `label="Tipo"` y las opciones «Sin deuda» (`'gift'`) e «Intercambio» (`'swap'`).
- Con «Intercambio», un `FormRow` «A cambio de su turno del», un `select` con las fechas de `routineTurns(s, WEEK[0], WEEK[6])` de esa misma rutina cuyo `assignee` sea la persona elegida.
  - Si no hay ninguna, un `<p className="hint">` con «Esa persona no tiene turnos de esta rutina esta semana.».
- Al guardar:
  - si no hay persona → error «Elige a quién cedes el turno.»;
  - si es intercambio sin fecha → «Elige el turno que recibes a cambio.»;
  - si no, `void proposeSwap(routine, date, to, tipo === 'swap' ? fecha : null)` y `onClose()`.
- Reinicia el estado al abrir con `useEffect`, como en `MealSheet`.

## 3. `TareasScreen.tsx`
- `type View = 'pendientes' | 'hechas' | 'rutinas'`. Añade la opción `{ value: 'rutinas', label: 'Rutinas' }` al `SegmentedControl`.
- Si `view === 'rutinas'`, renderiza `<RutinasView />` en lugar de la lista de tareas. Ajusta `subtitle` para que en esa vista diga «Turnos de esta semana».

Ejecuta en `prototype/`: `npx tsc -b` y `npx oxlint src` hasta que no haya errores. No ejecutes E2E.
