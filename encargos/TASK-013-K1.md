# TASK-013 (K1) · Modo cocina: temporizadores en los pasos (REQ-21)

Actúas como **agente de frontend**. Crea SOLO `prototype/src/core/cookTimers.ts` y `prototype/src/core/cookTimers.test.ts`. Lógica pura, sin React. No leas otros archivos.

**Si una prueba falla, corrige el código: nunca cambies la aserción.**

```ts
export interface StepTimer { minutes: number; label: string }   // label = el texto que lo originó, p. ej. «20 min»
export function stepTimers(step: string): StepTimer[]
export function formatClock(totalSeconds: number): string        // 75 → «1:15»; 3600 → «1:00:00»; 0 → «0:00»; negativos → «0:00»
export function scaleQty(qty: number, from: number, to: number): number   // redondeo a 1 decimal; si from <= 0 devuelve qty
```

## Reglas de `stepTimers`
Busca, sin distinguir mayúsculas ni tildes, estas formas y devuelve un temporizador por cada una, **en orden de aparición**:
- `N min`, `N mins`, `N minuto`, `N minutos` → N minutos.
- `N h`, `N hora`, `N horas` → N × 60.
- `N h M min` / `N hora y M minutos` / `N horas y M minutos` → un solo temporizador de N × 60 + M (no dos).
- Rango `N-M min` o `N a M minutos` → usa M (el mayor).
- `media hora` → 30; `un cuarto de hora` → 15; `una hora` → 60.
- Decimales con coma: `1,5 horas` → 90.
- Ignora números que no van seguidos de unidad de tiempo («2 huevos», «180 grados»).
- `minutes` siempre entero (redondea) y mayor que 0; descarta 0.

## Pruebas
- «Hornea 20 min a 180 grados» → `[{ minutes: 20, label: '20 min' }]`.
- «Cuece 10-12 minutos» → 12.
- «Deja reposar media hora» → 30.
- «Guisa 1 hora y 15 minutos» → un solo temporizador de 75.
- «1,5 horas en el horno» → 90.
- «Bate 2 huevos» → `[]`.
- «Sofríe 5 min y luego cuece 25 MINUTOS» → 5 y 25, en ese orden.
- `formatClock(75)` → «1:15»; `formatClock(3600)` → «1:00:00»; `formatClock(-3)` → «0:00».
- `scaleQty(250, 4, 6)` → 375; `scaleQty(1, 3, 2)` → 0.7; `scaleQty(5, 0, 2)` → 5.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20`; `npm --prefix prototype test -- src/core/cookTimers.test.ts 2>&1 | tail -30`. Repite hasta que pasen.
