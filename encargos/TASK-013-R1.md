# TASK-013 (R1) · Reparto justo: minutos por persona (REQ-22)

Actúas como **agente de frontend**. Crea SOLO `prototype/src/core/fairShare.ts` y `prototype/src/core/fairShare.test.ts`. Lógica pura, sin React. No leas otros archivos.

**Si una prueba falla, corrige el código: nunca cambies la aserción.**

## Entrada y salida
```ts
export interface ShareTask { assigneeId: string; date: string; durationMin?: number; done: boolean }
export interface ShareTurn { assignee: string | null; date: string; durationMin: number }
export interface PersonShare { accountId: string; name: string; assignedMin: number; doneMin: number; pct: number }
export function fairShare(input: {
  members: { id: string; name: string }[]
  tasks: ShareTask[]          // ya filtradas por audiencia (las que quien mira puede ver)
  turns: ShareTurn[]          // turnos de rutina de la semana
  from: string; to: string    // fechas 'YYYY-MM-DD', ambas incluidas
  defaultMin?: number         // minutos para tareas sin duración; por defecto 15
}): { people: PersonShare[]; totalMin: number; maxGapMin: number }
```
- Cuenta tareas y turnos con fecha entre `from` y `to`. Una tarea sin `durationMin` vale `defaultMin`. Los turnos sin persona (`assignee: null`) no cuentan.
- `assignedMin` = todos los minutos asignados a la persona; `doneMin` = solo los de tareas `done` (los turnos no tienen «hecho»: no suman a `doneMin`).
- `pct` = `assignedMin / totalMin` redondeado a entero (0 si `totalMin` es 0). Los porcentajes no tienen por qué sumar 100 exactos.
- Incluye a **todos** los miembros, aunque tengan 0. Orden: `assignedMin` descendente y, en empate, `name` con `localeCompare(…, 'es')`.
- `maxGapMin` = diferencia entre el mayor y el menor `assignedMin`.
- Ids de tareas de personas que ya no son miembros: se ignoran.

## Pruebas
Ana `a`, Leo `l`, Nora `n`. Semana del 16 al 22.
- Tarea de Ana 30 min hecha, tarea de Ana sin duración pendiente, turno de Leo 60 min, turno sin persona 20 min → Ana 45 (hecho 30), Leo 60, Nora 0; total 105; Leo primero; `maxGapMin` 60.
- Tarea del 23 no cuenta.
- `defaultMin: 10` cambia la tarea sin duración a 10.
- Sin nada → todos a 0, `pct` 0, total 0.
- Tarea de un id que no es miembro → ignorada.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20`; `npm --prefix prototype test -- src/core/fairShare.test.ts 2>&1 | tail -30`. Repite hasta que pasen.
