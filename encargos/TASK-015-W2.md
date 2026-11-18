# TASK-015 (W2) · Semanas reales: hoy real, semana elegida y datos de ejemplo en la semana actual

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/state/dates.ts` (líneas 1-3), `prototype/src/state/store.ts` (solo la línea `const seedEntities = …`), `prototype/playwright.config.ts` y `prototype/playwright.servidor.config.ts` (solo los `command` de `webServer`); crea `prototype/src/state/week.ts`. No leas otros archivos.

## Lo que ya existe
```ts
// '../core/weeks': isoFromLocal(d), addDaysIso(date, n), mondayOf(date), weekDates(monday), weekRangeLabel(monday), daysBetween(a, b), shiftDates(value, days)
```

## 1. `state/dates.ts` (líneas 1-3)
Sustituye las constantes fijas por:
```ts
import { isoFromLocal, mondayOf, weekDates } from '../core/weeks'

/** Hoy en la zona del dispositivo. `VITE_FAKE_TODAY` lo fija (pruebas y demostraciones). */
export const TODAY: string = import.meta.env.VITE_FAKE_TODAY ?? isoFromLocal(new Date())
/** Semana actual (de lunes a domingo). Las pantallas que cambian de semana usan `useWeek()` de './week'. */
export const WEEK: string[] = weekDates(mondayOf(TODAY))
```
(Conserva el resto del archivo tal cual. Quita el comentario antiguo de «semana ficticia del 9 al 15».)

## 2. `state/store.ts`: datos de ejemplo en la semana actual
Los datos de ejemplo están fechados en la semana del 9 al 15 de noviembre de 2026. Muévelos a la semana de hoy al sembrar:
```ts
const DEMO_MONDAY = '2026-11-09'
const seedEntities = () => {
  const all = REMOTE ? getAllEntities().filter((e) => e.type === 'member') : getAllEntities()
  return shiftDates(all, daysBetween(DEMO_MONDAY, mondayOf(TODAY)))
}
```
(importa `shiftDates`, `daysBetween` y `mondayOf` de `'../core/weeks'` y `TODAY` de `'./dates'` si no está ya importado).

## 3. `state/week.ts`: la semana que se está mirando
```ts
import { useSyncExternalStore } from 'react'
import { addDaysIso, mondayOf, weekDates, weekRangeLabel } from '../core/weeks'
import { TODAY } from './dates'

let monday = mondayOf(TODAY)
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function setWeek(m: string) { monday = mondayOf(m); emit() }
export const prevWeek = () => setWeek(addDaysIso(monday, -7))
export const nextWeek = () => setWeek(addDaysIso(monday, 7))
export const thisWeek = () => setWeek(TODAY)

export interface WeekView { monday: string; dates: string[]; label: string; isCurrent: boolean }
let cache: WeekView | null = null
function snapshot(): WeekView {
  if (!cache || cache.monday !== monday) cache = { monday, dates: weekDates(monday), label: weekRangeLabel(monday), isCurrent: monday === mondayOf(TODAY) }
  return cache
}
export function useWeek(): WeekView {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, snapshot, snapshot)
}
```

## 4. Pruebas con fecha fija
Las pruebas e2e esperan días concretos («Miércoles 11», «Domingo 15»). En los dos `playwright*.config.ts`, el `command` de `webServer` debe construir con la fecha fija: antepone `VITE_FAKE_TODAY=2026-11-11 ` a la orden `npx vite build …` (solo en la parte de build). Si el `command` encadena varias órdenes con `&&`, ponlo solo delante de la de `vite build`.
Añade también `VITE_FAKE_TODAY` al tipo de entorno si el proyecto lo declara en `src/vite-env.d.ts` (ábrelo solo si la compilación se queja de `import.meta.env.VITE_FAKE_TODAY`).

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run build 2>&1 | tail -20`, `npm --prefix prototype test 2>&1 | tail -15` y `npm --prefix prototype run e2e -- --project=chromium --reporter=line 2>&1 | tail -20`. **No relajes pruebas**: si alguna falla, explícalo.
