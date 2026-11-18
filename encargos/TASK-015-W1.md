# TASK-015 (W1) · Semanas reales: lógica de fechas

Actúas como **agente de frontend**. Crea SOLO `prototype/src/core/weeks.ts` y `prototype/src/core/weeks.test.ts`. Lógica pura, sin React. No leas otros archivos.

**Si una prueba falla, corrige el código: nunca cambies la aserción.** Las fechas son `'YYYY-MM-DD'` de calendario, **sin zona horaria**: haz la aritmética con `Date.UTC` y `getUTC*` para que no cambie el día en ningún huso horario.

```ts
export function isoFromLocal(d: Date): string                 // el día LOCAL de ese instante: getFullYear/getMonth/getDate → 'YYYY-MM-DD'
export function addDaysIso(date: string, n: number): string    // aritmética en UTC
export function mondayOf(date: string): string                 // lunes de su semana (semana de lunes a domingo)
export function weekDates(monday: string): string[]            // 7 fechas, de lunes a domingo
export function weekRangeLabel(monday: string): string         // ver formatos
export function daysBetween(a: string, b: string): number      // b − a en días
export function shiftDates<T>(value: T, days: number): T       // copia profunda donde cada string con forma exacta YYYY-MM-DD se desplaza `days` días
```

## Formatos de `weekRangeLabel` (español; meses en minúscula)
- Mismo mes: `'9 – 15 de noviembre'`.
- Distinto mes: `'30 de noviembre – 6 de diciembre'`.
- Distinto año: `'29 de diciembre de 2025 – 4 de enero de 2026'`.
Guion con espacios: « – » (U+2013). Meses: enero, febrero, marzo, abril, mayo, junio, julio, agosto, septiembre, octubre, noviembre, diciembre (lista fija leída con `.at(m - 1)`).

## `shiftDates`
Recorre objetos y arrays (no muta la entrada) y desplaza **solo** strings que sean exactamente `/^\d{4}-\d{2}-\d{2}$/`. No toca horas (`'18:00'`), ISO con hora (`'2026-11-11T08:00:00.000Z'`), ids ni números. Sirve para mover los datos de ejemplo a la semana actual.

## Pruebas
- `mondayOf('2026-11-11')` → `'2026-11-09'`; `mondayOf('2026-11-09')` → `'2026-11-09'`; `mondayOf('2026-11-15')` → `'2026-11-09'`; `mondayOf('2026-01-01')` → `'2025-12-29'`.
- `addDaysIso('2026-03-28', 2)` → `'2026-03-30'` (cambio de hora en España); `addDaysIso('2026-12-31', 1)` → `'2027-01-01'`; `addDaysIso('2026-03-01', -1)` → `'2026-02-28'`.
- `weekDates('2026-11-09')` → del 9 al 15.
- Los tres formatos de `weekRangeLabel`: `'2026-11-09'`, `'2026-11-30'`, `'2025-12-29'`.
- `daysBetween('2026-11-09', '2026-11-16')` → 7.
- `shiftDates({ date: '2026-11-11', time: '18:00', at: '2026-11-11T08:00:00.000Z', list: ['2026-11-09'], n: 3 }, 7)` → `{ date: '2026-11-18', time: '18:00', at: '2026-11-11T08:00:00.000Z', list: ['2026-11-16'], n: 3 }`, y la entrada no cambia.
- `isoFromLocal(new Date(2026, 10, 11, 23, 30))` → `'2026-11-11'`.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run build 2>&1 | tail -20`; `npm --prefix prototype test -- src/core/weeks.test.ts 2>&1 | tail -30`. Repite hasta que pasen.
