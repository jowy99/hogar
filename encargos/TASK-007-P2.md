# TASK-007 (P2) · Entrada del planificador a partir de los datos de la app (REQ-14)

Actúas como **agente de frontend**. Crea SOLO dos archivos nuevos: `prototype/src/core/plannerInput.ts` y `prototype/src/core/plannerInput.test.ts`. Lógica pura: sin React, sin DOM y sin IndexedDB. No leas otros archivos: todo lo que necesitas está aquí.

**Si una prueba falla, corrige el código: nunca cambies la aserción para que pase.** Si crees que una prueba del encargo está mal, déjala fallando y explícalo en tu respuesta final.

## Tipos que ya existen (impórtalos, no los copies)
```ts
// import type { CalendarEvent, Task, Routine } from './model'
// import type { Occurrence } from './routines'
// import type { PlannerRequest } from './planner'
CalendarEvent = { id; title; date: 'YYYY-MM-DD'; start: 'HH:MM'; end: 'HH:MM'; ownerId: string; audience; version }
Task = { id; title; date; time?: 'HH:MM'; durationMin?: number; assigneeId: string; done: boolean; version }
Routine = { id; title; durationMin; window: { from: 'HH:MM'; to: 'HH:MM' } | null; assignment: { mode: 'fixed' | 'voluntary' | 'rotating'; people: string[] }; version; ... }
Occurrence = { occurrenceId; routineId; date; index; assignee: string | null; swappedBy: string | null }
```

## Funciones a exportar
1. `toIso(date: string, time: string): string` → `new Date(\`${date}T${time}:00\`).toISOString()` (hora local del dispositivo).
2. `fromIso(iso: string): { date: string; time: string }` → inversa con la hora local (`getFullYear`, `getMonth`, `getDate`, `getHours`, `getMinutes`, con ceros a la izquierda).
3. `weekDates(weekStart: string): string[]` → los 7 días `YYYY-MM-DD` desde `weekStart` (lunes). Usa fechas locales, no sumes milisegundos en UTC.
4. `buildPlannerRequest(input): PlannerRequest` con
```ts
interface PlannerInput {
  weekStart: string            // lunes 'YYYY-MM-DD'
  timeZone: string             // se copia tal cual
  memberIds: string[]
  events: CalendarEvent[]
  tasks: Task[]
  turns: { routine: Routine; occurrence: Occurrence }[]
  dayStart?: string            // por defecto '08:00'
  dayEnd?: string              // por defecto '22:00'
}
```
   - `week` = `weekStart`.
   - **Disponibilidad**: para cada persona y cada día de la semana, el tramo `[dayStart, dayEnd]` menos sus bloques ocupados. Bloques ocupados de una persona: los eventos cuyo `ownerId` es ella y sus tareas (`assigneeId`) que tienen `time` y `durationMin` y no están `done`. Recorta cada bloque al tramo del día, fusiona los que se solapen y devuelve los huecos libres de **al menos 1 minuto**, en orden. **No copies títulos ni motivos**: la salida solo lleva `accountId`, `start` y `end` (ISO con `toIso`).
   - **Tareas**: una por turno (`turns`), con:
     - `occurrenceId` = `occurrence.occurrenceId`, `durationMin` = `routine.durationMin`, `version` = `routine.version`;
     - `deadline` = `toIso(occurrence.date, dayEnd)`;
     - `window` = si `routine.window`, `{ start: toIso(date, window.from), end: toIso(date, window.to) }`; si no, sin `window`;
     - si `routine.assignment.mode` es `'voluntary'` o `occurrence.assignee` es `null` → `candidates` = `routine.assignment.people` (sin `fixedAccountId`);
     - si no → `fixedAccountId` = `occurrence.assignee` (así se respeta la rotación y los relevos).
   - Ignora los turnos con fecha fuera de la semana.

## Pruebas (vitest)
Ana `a`, Leo `l`; semana `2026-11-16`. Construye fechas esperadas con `toIso`, así las pruebas no dependen de la zona horaria del equipo.
- `weekDates('2026-11-16')` → del 16 al 22.
- `fromIso(toIso('2026-11-17', '18:30'))` → `{ date: '2026-11-17', time: '18:30' }`.
- Sin eventos ni tareas: 14 huecos (7 por persona), cada uno de 08:00 a 22:00.
- Evento de Ana el lunes de 07:00 a 15:00 → el lunes de Ana empieza a las 15:00; Leo sigue con 08:00–22:00. El evento se titula «Médico» y el texto «Médico» no aparece en `JSON.stringify` del resultado.
- Dos eventos de Ana el martes que se solapan (10:00–12:00 y 11:00–13:00) y una tarea suya a las 18:00 de 30 min → martes de Ana: 08:00–10:00, 13:00–18:00, 18:30–22:00. Si la tarea está `done`, no ocupa.
- Turno rotatorio con `assignee: 'l'` → `fixedAccountId: 'l'`. Turno voluntario con `people: ['a','l']` → `candidates: ['a','l']` y sin `fixedAccountId`.
- La ventana `19:00–20:00` se traduce con `toIso`; una rutina sin ventana no lleva la clave `window`.
- Un turno del 23 de noviembre no aparece.
- Encadenado con el planificador: `plan(buildPlannerRequest(...), { a: 'Ana', l: 'Leo' })` con Ana ocupada el lunes de 08:00 a 22:00 y un turno fijo de Ana de 60 min el lunes → queda en `unassigned` con el motivo de Ana.

Ejecuta en `prototype/`: `npx tsc -b` y `npx vitest run src/core/plannerInput.test.ts` hasta que pasen.
