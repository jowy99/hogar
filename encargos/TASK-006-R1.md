# TASK-006 (R1) · Contrato de rutinas y relevos (REQ-10, CON-03)

Actúas como **agente de backend**. Escribe SOLO en `contracts/`. Copia el estilo de `contracts/schemas/meal-suggestion.json`: JSON Schema 2020-12, `$id` `https://organizador.local/schemas/<nombre>.json` y `additionalProperties: false` en cada objeto. No leas archivos largos.

## Reglas confirmadas (SPEC, «Rutinas y agenda»)
- Cada rutina decide su recurrencia y si la asignación es fija, voluntaria o rotatoria.
- Calendario fijo: una ocurrencia omitida no mueve la rotación.
- Un relevo puntual no deja deuda (DEC-08).
- Un intercambio de fechas concretas necesita la aceptación de las dos personas.

## 1. `contracts/schemas/routine.json`
Campos, todos obligatorios:
- `title` (string de 1 a 80);
- `durationMin` (entero de 5 a 480);
- `startDate` (string `format: date`);
- `recurrence`: objeto `{ every, interval, weekdays }`:
  - `every`: `"day"` o `"week"`;
  - `interval`: entero de 1 a 8;
  - `weekdays`: array de enteros de 0 a 6 (0 = lunes), sin repetidos (`uniqueItems: true`), de 0 a 7 elementos;
  - con `if`/`then`: si `every` es `"week"`, `weekdays` necesita `minItems: 1`.
- `assignment`: objeto `{ mode, people }`:
  - `mode`: `"fixed"`, `"voluntary"` o `"rotating"`;
  - `people`: array de uuid, de 1 a 12, sin repetidos;
  - con `if`/`then`: si `mode` es `"fixed"`, `people` tiene `maxItems: 1`; si es `"rotating"`, `minItems: 2`.
- `window`: objeto `{ from, to }` con strings `HH:MM` (`pattern: "^([01]\\d|2[0-3]):[0-5]\\d$"`), o `null`.
- `active`: boolean.

## 2. `contracts/schemas/swap.json` (relevo o intercambio)
Campos, todos obligatorios:
- `occurrence`: objeto `{ routineId (uuid), date (date) }`, el turno que se cede;
- `from` (uuid): quien tiene el turno;
- `to` (uuid): quien lo cubre;
- `acceptedByFrom` (boolean);
- `acceptedByTo` (boolean);
- `compensation`: `{ routineId, date }` o `null`. Si no es `null`, es un intercambio: `from` hará ese otro turno, que hoy es de `to`. Sin compensación, no hay deuda;
- `status`: `"proposed"`, `"confirmed"`, `"rejected"` o `"cancelled"`;
- `basedOnVersion`: entero ≥ 1, la versión de la rutina cuando se propuso.

## 3. Tipos de entidad
Añade `"routine"` y `"swap"` al `enum` de `entityType`:
- en `contracts/schemas/operation.json`;
- en los dos `enum` de `contracts/schemas/pull-response.json`.

## 4. Fixtures (nombres de archivo en kebab-case)
Cuentas: Ana `a1a1a1a1-0000-0000-0000-000000000001`, Leo `e1e1e1e1-0000-0000-0000-000000000003`, Nora `e1e1e1e1-0000-0000-0000-000000000004`.
- `valid/routine-cocinar-rotatoria.json`: «Cocinar la cena», semanal, `interval` 1, `weekdays [0,1,2,3,4]`, rotatoria entre Ana y Leo, 60 minutos, ventana 19:00–20:00.
- `valid/routine-paseo-fija.json`: «Pasear al perro», diaria, fija para Nora, sin ventana.
- `valid/swap-relevo-sin-deuda.json`: Leo cede a Ana el turno del 2026-11-12, sin compensación, propuesto, solo con `acceptedByFrom`.
- `valid/swap-intercambio.json`: con compensación el 2026-11-13, las dos aceptaciones y confirmado.
- `invalid/routine-rotating-one-person.json`: rotatoria con una sola persona.
- `invalid/routine-week-without-days.json`: semanal con `weekdays` vacío.
- `invalid/swap-bad-status.json`: con `status` igual a `"maybe"`.

En `contracts/`, ejecuta `npm run types` y después `npm test` hasta que pase.
