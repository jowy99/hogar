# TASK-020 (U5) · Día en cada tarea

TRES archivos.

1. `prototype/src/state/dates.ts`: añade al final
```ts
/** Día de una tarea respecto a hoy: «Hoy», «Mañana», «Atrasada · Vie 20 nov» o «Jue 26 nov». */
export function dueLabel(d: string, done = false): string {
  if (d === TODAY) return 'Hoy'
  if (d === addDays(TODAY, 1)) return 'Mañana'
  return d < TODAY && !done ? `Atrasada · ${shortDate(d)}` : shortDate(d)
}
```
2. `prototype/src/screens/HoyScreen.tsx`, función `TaskRow`: añade la prop opcional `showDate?: boolean` y cambia `meta` a
   `const meta = [showDate && dueLabel(task.date, task.done), task.time, task.durationMin && \`${task.durationMin} min\`].filter(Boolean).join(' · ')`
   Importa `dueLabel` de `../state/dates`.
3. `prototype/src/screens/TareasScreen.tsx`: pasa `showDate` a los dos `<TaskRow … />`. En la vista de pendientes, ordena las tareas de cada persona por fecha y hora: sustituye `{tasks.map((t) =>` por `{[...tasks].sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '99').localeCompare(b.time ?? '99')).map((t) =>`.

Comprueba con `npm --prefix prototype run check`. Resume en 3 líneas.
