# TASK-020 (U6) · Editar tareas

CUATRO archivos, cambios pequeños. Haz un paso, comprueba y sigue.

1. `prototype/src/ui/ListRow/ListRow.tsx` y `ListRow.css`: hoy una fila con casilla no se puede abrir con el teclado. En `front`, sustituye `<span className="t">{title}{subtitle && <span className="sub">{subtitle}</span>}</span>` por:
```tsx
      <span
        className={cx('t', !!onCheck && !!onClick && 't-open')}
        {...(onCheck && onClick ? {
          role: 'button', tabIndex: 0,
          onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); onClick() } },
        } : {})}
      >{title}{subtitle && <span className="sub">{subtitle}</span>}</span>
```
   En `ListRow.css` añade al final: `.t-open{cursor:pointer}.t-open:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:6px}`

2. `prototype/src/screens/NewTaskSheet.tsx`: añade la prop opcional `task?: Task` (tipo de `../core/model`). Con `task`:
   - al abrirse carga sus valores con un `useEffect` sobre `[open, task, defaultDate]` (si `!open` no hace nada; con `task` pone title, date, time ?? '', durationMin ?? 30, assigneeId; sin `task` deja '', defaultDate, '18:00', 30 y `s.members[0]?.id ?? ''`; en ambos casos `setError('')`).
   - título «Editar tarea» en vez de «Nueva tarea».
   - al confirmar llama a `updateTask(task, { title: title.trim(), date, time: time || undefined, durationMin: duration, assigneeId: assignee })` en vez de `addTask`.
   - al final de la hoja, un `<TextButton danger onClick={() => { void deleteTask(task); close() }}>Borrar tarea</TextButton>` (`TextButton` está en `../ui`; `updateTask` y `deleteTask` en `../state/store`).
   El día se elige con `<input id="nt-date" type="date" value={date} onChange=… />` en lugar del `select`, para poder poner cualquier fecha; borra `days`, `week` y los imports que sobren. Si la fecha queda vacía, muestra el error «Elige un día.».
   En `addTask` usa también `time: time || undefined`.

3. `prototype/src/screens/HoyScreen.tsx`: `TaskRow` acepta `onEdit?: (t: Task) => void`. Si existe: pasa `onClick={() => onEdit(task)}` a `ListRow` y añade como PRIMER elemento de `menuItems` `{ label: 'Editar', icon: 'pencil', onSelect: () => onEdit(task) }`.
   En `HoyScreen`, estado `const [editing, setEditing] = useState<Task | undefined>()`; pásalo como `onEdit` a todos los `TaskRow` (por `Today`, `Week` y `Tomorrow`) y usa una sola hoja: `<NewTaskSheet open={sheet || !!editing} task={editing} onClose={() => { setSheet(false); setEditing(undefined) }} defaultDate={TODAY} />`.
   Si la persona es menor no hay edición: `const canEdit = s.members.find((m) => m.id === ME)?.role !== 'menor'` y pasa `onEdit={canEdit ? setEditing : undefined}`.

4. `prototype/src/screens/TareasScreen.tsx`: igual que en el paso 3 (mismo estado, misma hoja única, mismo `canEdit`; `ME` se importa de `../state/store`).

Comprueba con `npm --prefix prototype run check`. Si una prueba falla, corrige el código, nunca la aserción. Resume en 5 líneas.
