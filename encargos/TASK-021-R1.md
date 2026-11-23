# TASK-021 (R1) · Rutinas personalizables: lógica

DOS archivos de código y UNO de pruebas. Lógica pura.

## 1. `contracts/lib/routines.ts`
Cambia la interfaz `Routine` a:
```ts
export interface Routine {
  title: string;
  durationMin: number;
  startDate: string;
  /** Último día con turnos, incluido. Sin él, no termina. */
  endDate?: string;
  recurrence: { every: 'day' | 'week' | 'month'; interval: number; weekdays: number[]; /** Solo `month`: 1-31; si el mes es más corto, su último día. */ monthDay?: number };
  assignment: { mode: 'fixed' | 'voluntary' | 'rotating' | 'weekday'; people: string[]; /** Solo `weekday`: «0» lunes … «6» domingo. */ byWeekday?: Record<string, string> };
  window: { from: string; to: string } | null;
  /** Hora común; null o ausente = sin hora. */
  time?: string | null;
  /** Hora distinta en un día de la semana («0» lunes … «6» domingo); null = sin hora ese día. */
  times?: Record<string, string | null>;
  /** Cambios de un solo turno. */
  exceptions?: RoutineException[];
  active: boolean;
}

export interface RoutineException {
  date: string;
  skip?: boolean;
  time?: string | null;
  title?: string;
  durationMin?: number;
  assigneeId?: string;
}
```
Añade a `Occurrence`: `time: string | null; title: string; durationMin: number;`.

Reglas (modifica `occurrenceDates`, `baseAssignee` y `occurrences`; no toques `canConfirmSwap`):
- **endDate:** no hay ocurrencias después de `endDate`. Los índices no cambian.
- **month:** una ocurrencia cada `interval` meses, contando desde el mes de `startDate`. El día es `monthDay` (o el día de `startDate` si falta); si el mes no lo tiene, su último día. No hay ocurrencia antes de `startDate` y esa no cuenta para el índice. El índice sube 1 por cada ocurrencia válida (también las anteriores a `from`).
- **baseAssignee(r, index, date?)**: con modo `weekday` devuelve `r.assignment.byWeekday?.[String(díaSemana(date))] ?? null` (0 = lunes). Los demás modos no cambian.
- **occurrences**:
  - Si hay una excepción con esa fecha y `skip: true`, el turno no aparece, pero el índice de los demás NO cambia.
  - `time`: el de la excepción si tiene la propiedad `time` (aunque sea null); si no, `times[díaSemana]` si existe esa clave (aunque sea null); si no, `r.time ?? null`.
  - `title` y `durationMin`: los de la excepción si existen; si no, los de la rutina.
  - responsable: relevo confirmado (como hoy) > `assigneeId` de la excepción > responsable base.

Añade al final:
```ts
/** Divide una rutina: la actual termina el día antes de `date` y la nueva empieza en `date` conservando el orden de rotación. */
export function splitRoutine(r: Routine, date: string): { before: Routine; after: Routine } 
```
- `before`: copia con `endDate` = día anterior a `date` y solo las excepciones anteriores a `date`.
- `after`: copia con `startDate` = la fecha de la primera ocurrencia en o después de `date` (búscala hasta 400 días; si no hay, `date`), sin `endDate` salvo que `r` lo tuviera, y solo las excepciones desde `date`. Si el modo es `rotating`, rota `people` para que la persona de la primera ocurrencia sea la misma que tenía en `r`.
- No modifiques `r` (usa copias).

## 2. `contracts/schemas/routine.json`
Añade al esquema (sin quitar nada más): `endDate` (string, format date); en `recurrence.every` el valor `month` y la propiedad `monthDay` (integer 1-31); en `assignment.mode` el valor `weekday` y la propiedad `byWeekday` (object; `propertyNames` pattern `^[0-6]$`; valores string format uuid); `time` (oneOf null o string con el mismo patrón de hora que `window.from`); `times` (object; `propertyNames` pattern `^[0-6]$`; valores null o ese patrón de hora); `exceptions` (array, maxItems 200, objetos con `date` obligatorio y opcionales `skip` boolean, `time`, `title` 1-80, `durationMin` 5-480, `assigneeId` uuid; `additionalProperties: false`). Si `mode` es `weekday`, `byWeekday` es obligatorio (en el `if/else` existente, añade otro nivel).
Después ejecuta `npm --prefix contracts run types`.

## 3. Pruebas: `server/test/routines-personalizables.test.ts`
Con `node:test` y `node:assert/strict`; importa de `../../contracts/lib/routines.ts`. Una prueba por punto:
1. Mensual día 31 desde 2026-01-31: hasta 2026-04-30 da 01-31, 02-28, 03-31, 04-30 con índices 0,1,2,3.
2. Mensual interval 2 desde 2026-01-15: hasta 2026-06-30 da 01-15, 03-15, 05-15.
3. `endDate` 2026-11-25 en una diaria desde 2026-11-23: entre 11-23 y 11-30 da 3 turnos.
4. Semanal lunes y sábado con `time: '18:00'` y `times: { '5': '10:00' }`: el lunes 18:00 y el sábado 10:00. Con `times: { '5': null }`, el sábado null.
5. `weekday`: byWeekday { '0': 'ana', '2': 'leo' } semanal lunes y miércoles → ana y leo.
6. Excepción `skip` en el segundo turno de una rotación diaria de 3 personas: el tercero sigue siendo de la tercera persona.
7. Excepción con `assigneeId`, `time` y `title`: se aplican solo ese día.
8. Un relevo confirmado gana a la excepción `assigneeId`.
9. `splitRoutine` de una rotación diaria de [ana, leo, nora] desde 2026-11-23 partida en 2026-11-25: `before.endDate` 2026-11-24; el primer turno de `after` es 2026-11-25 y de nora; el 26 es de ana. La rutina original no cambia.
10. `splitRoutine` semanal (lunes) partida un miércoles: `after.startDate` es el lunes siguiente.

Ejecuta `npm --prefix contracts test` y `npm --prefix server test`. Si una prueba del encargo falla, corrige el código, nunca la aserción. Otras pruebas que comparen una ocurrencia completa pueden necesitar los tres campos nuevos: añádelos. Resume en 5 líneas.
