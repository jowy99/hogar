# TASK-024 (D2) · Arrastrar tareas y eventos

Archivos: `prototype/src/screens/TareasScreen.tsx`, `prototype/src/screens/HoyScreen.tsx`, `prototype/src/ui/GroupedSection/GroupedSection.tsx`.

1. `GroupedSection`: props opcionales `drop?: string` y `accept?: string`; en la `<section>` añade `data-drop={drop} data-accept={accept}`.
2. `TaskRow` (en HoyScreen): si hay `onEdit`, pasa `drag={`task:${task.id}`}` a `ListRow`.
3. `TareasScreen`, vista pendientes: `const zone = useDragZone<HTMLDivElement>(({ id, target }) => { const t = s.tasks.find((x) => x.id === id); if (t && t.assigneeId !== target) void updateTask(t, { assigneeId: target }) }, canEdit)` y `ref={zone}` en `<div className="cols">` de pendientes. Cada `GroupedSection` de persona lleva `drop={member.id} accept="task"`. Muestra también a las personas SIN tareas pendientes, con `<ListRow title="Sin tareas" />`, para poder soltar ahí. La zona debe existir siempre que la vista sea pendientes.
4. `HoyScreen`, función `Week`: envuelve el `map` de días en `<div ref={zone}>`. `useDragZone` con: tipo `task` → `updateTask(t, { date: target })` si cambia; tipo `event` → si el evento es propio (`e.ownerId === ME`) `updateEvent(e, { date: target })` (búscala en `../state/store`; si tiene otro nombre, usa la que actualiza un evento). Cada `GroupedSection` de día lleva `drop={d} accept="task event"`. Las filas de eventos propios llevan `drag={`event:${e.id}`}`.
5. Alternativa sin arrastrar, en `TaskRow.menuItems`: sustituye «Cambiar responsable» por una entrada «Pasar a <nombre>» por cada persona que no sea la responsable (icono `person`).

Comprueba con `npm --prefix prototype run check`. Si una prueba falla, corrige el código, nunca la aserción. Resume en 4 líneas.
