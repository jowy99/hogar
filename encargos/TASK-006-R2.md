# TASK-006 (R2) · Ocurrencias, rotación y relevos: módulo compartido

Actúas como **agente de backend**. Crea SOLO dos archivos nuevos:
- `contracts/lib/routines.ts`: lógica pura que usarán el servidor y la app;
- `server/test/routines.test.ts`: sus pruebas.

No leas otros archivos. Node ejecuta TypeScript sin compilar: nada de `enum`, `namespace` ni `import x = require()`. Usa `import type` para los tipos y sin dependencias.

## Tipos
Decláralos y expórtalos en `routines.ts`. Son los del contrato `routine.json` y `swap.json`.
```ts
export interface Routine { title: string; durationMin: number; startDate: string; recurrence: { every: 'day' | 'week'; interval: number; weekdays: number[] }; assignment: { mode: 'fixed' | 'voluntary' | 'rotating'; people: string[] }; window: { from: string; to: string } | null; active: boolean }
export interface Swap { occurrence: { routineId: string; date: string }; from: string; to: string; acceptedByFrom: boolean; acceptedByTo: boolean; compensation: { routineId: string; date: string } | null; status: 'proposed' | 'confirmed' | 'rejected' | 'cancelled'; basedOnVersion: number }
export interface Occurrence { occurrenceId: string; routineId: string; date: string; index: number; assignee: string | null; swappedBy: string | null }
```

## Fechas
Las fechas son `YYYY-MM-DD` y se calculan en UTC: `new Date(date + 'T00:00:00Z')`. Así no hay problemas de zona horaria ni de cambio de hora. El día de la semana va con 0 = lunes: `(getUTCDay() + 6) % 7`.

## Funciones (exportadas)
1. `occurrenceDates(r: Routine, from: string, to: string): { date: string; index: number }[]`. Fechas de la rutina en el rango `[from, to]`, ambos incluidos. `index` es el número de la ocurrencia contada **desde `startDate`**, empezando en 0, aunque el rango empiece después. Nada antes de `startDate`.
   - `every: 'day'`: hay ocurrencia cuando `díasDesdeInicio % interval === 0`.
   - `every: 'week'`:
     - la semana de `startDate` es la semana 0, y las semanas empiezan en lunes;
     - hay ocurrencia en las semanas con `semana % interval === 0`, en los días de `weekdays`, y sin fechas anteriores a `startDate`;
     - `index` cuenta las ocurrencias en orden desde `startDate`.
   - Si `active` es `false`, devuelve `[]`.
2. `baseAssignee(r: Routine, index: number): string | null`:
   - `fixed` → `people[0]`;
   - `rotating` → `people[index % people.length]`;
   - `voluntary` → `null`.

   La rotación depende **solo** del índice del calendario: si se omite una ocurrencia, la siguiente no cambia (AC-10).
3. `occurrences(routineId: string, r: Routine, from: string, to: string, swaps: Swap[]): Occurrence[]`:
   - `occurrenceId` = `` `${routineId}:${date}` ``;
   - `assignee` = `baseAssignee`;
   - aplica solo los relevos con `status === 'confirmed'`:
     - si el relevo apunta a esa ocurrencia, `assignee = to` y `swappedBy = swap.from`;
     - si es la `compensation` de un relevo, `assignee = swap.from` y `swappedBy = swap.to`;
   - el resto, con `swappedBy: null`.
4. `canConfirmSwap(s: Swap, currentAssignee: string | null, routineVersion: number): { ok: true } | { ok: false; reason: string }`, con estos motivos, en este orden:
   1. sin las dos aceptaciones → `'Faltan aceptaciones: hacen falta las dos personas.'`;
   2. `currentAssignee !== s.from` → `'El turno ya no es de quien lo cede.'`;
   3. `routineVersion !== s.basedOnVersion` → `'La rutina cambió desde que se propuso el relevo.'`;
   4. si no, `{ ok: true }`.

## Pruebas (node:test, `import { test } from 'node:test'` y `import * as assert from 'node:assert/strict'`)
- Diaria con `interval` 2 desde el 2026-11-09: en el rango 09–15 → fechas 09, 11, 13 y 15, con índices 0, 1, 2 y 3.
- Semanal de lunes a viernes desde el lunes 2026-11-09: 5 fechas en la semana del 9 al 15. Con el rango de la semana siguiente, los índices empiezan en 5.
- Semanal con `interval` 2: la semana del 16 no tiene ocurrencias y la del 23 sí.
- `startDate` en mitad de semana (miércoles 11): el lunes 9 y el martes 10 no salen.
- Rotatoria Ana/Leo, de lunes a viernes: el lunes es de Ana, el martes de Leo, el miércoles de Ana. **AC-10:** tras «omitir» el martes (no hacer nada), el miércoles sigue siendo de Ana.
- Fija y voluntaria.
- Relevo confirmado sin compensación: ese día es de `to`, el siguiente conserva su plan y no hay deuda.
- Intercambio con compensación: se cambian los dos días.
- Relevo `proposed` o `rejected`: no cambia nada.
- `canConfirmSwap`: los tres motivos y el caso correcto.
- `active: false` → `[]`.

Ejecuta en `server/`: `npm test` y `npm run typecheck` hasta que pasen todas, también las anteriores. Si `typecheck` no incluye `../contracts/lib`, no toques `tsconfig`: basta con que `npm test` pase.
