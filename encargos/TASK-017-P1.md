# TASK-017 (P1) · Pruebas de `prototype/src/state/dates.ts`

Crea SOLO `prototype/src/state/dates.test.ts`. No cambies ningún otro archivo. Lee solo `prototype/src/state/dates.ts`.

Usa Vitest: `import { describe, it, expect } from 'vitest'` e importa de `./dates`.

Casos (fechas ficticias de noviembre de 2026; el 11 es miércoles):
- `longDate('2026-11-11')` → `'Miércoles, 11 de noviembre'`
- `dayLabel('2026-11-11')` → `'Miércoles 11'`
- `shortDate('2026-11-11')` → `'Mié 11 nov'`
- `addDays('2026-11-11', 1)` → `'2026-11-12'`; `addDays('2026-11-11', -11)` → `'2026-10-31'`; `addDays('2026-12-31', 1)` → `'2027-01-01'`; `addDays('2026-11-11', 0)` → `'2026-11-11'`
- `addDays` cruzando el cambio de hora de octubre: `addDays('2026-10-24', 2)` → `'2026-10-26'`

Ejecuta desde la raíz del proyecto: `npm --prefix prototype exec -- vitest run src/state/dates.test.ts`

Si una prueba falla, NO cambies la expectativa ni `dates.ts`: déjala como está y explica en tu respuesta cuál falla y con qué valor real. Al terminar, resume en 5 líneas qué has escrito y el resultado exacto de la ejecución (copia la línea de «Tests»).
