# TASK-007 (P1) · Planificador de limpieza en el dispositivo (REQ-14, CON-03)

Actúas como **agente de frontend**. Crea SOLO dos archivos nuevos: `prototype/src/core/planner.ts` y `prototype/src/core/planner.test.ts`. Lógica pura: sin React, sin DOM y sin IndexedDB. No leas otros archivos.

**Si una prueba falla, corrige el código: nunca cambies la aserción para que pase.** Si crees que una prueba del encargo está mal, déjala fallando y explícalo en tu respuesta final.

## Regla de producto (SPEC, decisión técnica confirmada)
El plan se calcula en el dispositivo y funciona en modo avión. Por orden:
1. respeta los compromisos fijos, el plazo, la elegibilidad y la rotación;
2. prefiere la ventana indicada;
3. reparte de forma razonable los minutos entre las personas elegibles;
4. entre opciones equivalentes, conserva el plan existente.

Si una tarea no cabe, explica el motivo. Una persona revisa el plan antes de aplicarlo.

## Tipos (contrato `planner-request.json` y `planner-response.json`; decláralos y expórtalos)
```ts
export interface PlannerRequest {
  week: string; timeZone: string
  availability: { accountId: string; start: string; end: string }[]   // HUECOS LIBRES (ISO con Z)
  tasks: { occurrenceId: string; durationMin: number; deadline: string; window?: { start: string; end: string }; fixedAccountId?: string; candidates?: string[]; version: number }[]
}
export interface Proposal { occurrenceId: string; accountId: string; start: string; end: string; reason: string; revision: number }
export interface PlannerResponse { proposals: Proposal[]; unassigned: { occurrenceId: string; reason: string }[] }
export type PreviousPlan = { occurrenceId: string; accountId: string; start: string }[]
```

## `export function plan(req: PlannerRequest, names: Record<string, string>, previous: PreviousPlan = []): PlannerResponse`
Trabaja en milisegundos con `Date.parse` y devuelve las fechas con `new Date(ms).toISOString()`.

1. **Orden de las tareas:**
   1. primero las de `fixedAccountId`;
   2. después por `deadline` ascendente;
   3. después por `durationMin` descendente;
   4. y por último por `occurrenceId`, para que el resultado sea estable.
2. **Personas elegibles:**
   - `fixedAccountId` → solo esa;
   - si no, `candidates`;
   - si no hay candidatos, todas las personas que aparecen en `availability`.
3. **Huecos de cada persona:** sus bloques de `availability` menos lo que ya se le ha asignado en este plan. Un hueco vale si:
   - dura al menos `durationMin`;
   - termina antes o justo en el `deadline`;
   - y, si hay `window`, cae entero dentro de ella.

   Si con ventana no hay ningún hueco, prueba sin ventana: es una preferencia, no una obligación.
   Para cada persona, toma el **primer** hueco válido (el más temprano) y empieza la tarea al inicio de ese hueco.
4. **Plan anterior:** si `previous` tiene esta `occurrenceId` y esa persona y esa hora de inicio siguen siendo posibles (persona elegible, hueco libre en ese momento, dentro del plazo), mantenlo con el motivo `'Se mantiene el plan anterior'`.
5. **Si no:** entre las personas con hueco, elige la que lleva **menos minutos asignados** en este plan. Si empatan, la de hueco más temprano; si siguen empatadas, la que va antes en el orden de elegibles.
6. **Motivo**, `reason`:
   - fija → `` `Turno fijo de ${nombre}` ``;
   - si va dentro de la ventana → `` `${nombre} tiene hueco en la franja preferida` ``;
   - si no → `` `${nombre} es quien menos minutos lleva esta semana` ``.

   El nombre sale de `names[id]`, o de `'otra persona'` si no está.
7. **Sin hueco** → va a `unassigned` con `reason`:
   - si la persona elegible es solo una → `` `${nombre} no tiene un hueco de ${durationMin} min antes del plazo` ``;
   - si son varias → `` `Nadie tiene un hueco de ${durationMin} min antes del plazo` ``.
8. `revision` = `task.version`.

## Pruebas (vitest)
Ana `a`, Leo `l` y `names = { a: 'Ana', l: 'Leo' }`. Las fechas son de la semana del 2026-11-16, en Z.
- **AC-14:**
  - huecos: Ana trabaja de 7 a 15, así que tiene libre de 15:00 a 21:00 de lunes a viernes; Leo tiene libre el sábado 21 de 09:00 a 13:00;
  - tarea fija de Leo de 45 min con plazo el domingo 22 a las 20:00 → sale el sábado a las 09:00;
  - tarea de 120 min solo para Ana con plazo el lunes 16 a las 16:00 → `unassigned` con el motivo de Ana.
- Ventana preferida: la tarea con ventana el martes de 18:00 a 20:00 se coloca a las 18:00 y su motivo menciona la franja.
- Ventana imposible: cae fuera de la ventana, pero se coloca.
- Reparto: tres tareas de 30 min sin persona fija, con Ana y Leo libres todo el lunes → quedan repartidas 2 y 1 (no 3 y 0).
- No se solapan: dos tareas de la misma persona no comparten tiempo.
- Plan anterior: si sigue siendo posible, se mantiene con su motivo. Si la persona ya no tiene ese hueco, se recalcula.
- Determinista: la misma entrada con las tareas en otro orden da el mismo resultado.

Ejecuta en `prototype/`: `npx tsc -b` y `npx vitest run src/core/planner.test.ts` hasta que pasen.
