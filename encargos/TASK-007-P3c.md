# TASK-007 (P3c) · Plan de limpieza: solo desde hoy y motivo de rotación

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/state/cleaningPlan.ts`. No leas otros archivos.

1. **Solo desde hoy:** hoy propone turnos de días ya pasados. Importa `TODAY` de `'./dates'` (vale `'2026-11-11'`) y usa `routineTurns(s, TODAY, WEEK[6])` en lugar de `routineTurns(s, WEEK[0], WEEK[6])`, tanto en `cleaningPlan` como en `applyCleaningPlan`. Deja `weekStart: WEEK[0]` en `buildPlannerRequest` (la disponibilidad sigue siendo de la semana).
2. **Motivo de rotación:** en una rutina con `routine.assignment.mode === 'rotating'`, el planificador devuelve «Turno fijo de X». Al construir cada `PlanItem`, si la rutina es rotatoria y el motivo empieza por `'Turno fijo de '`, sustitúyelo por `` `Le toca a ${nombre} por rotación` ``. Si la ocurrencia tiene `occurrence.swappedBy` distinto de `null`, usa `` `Cubre ${nombre} por un relevo` ``. Los demás motivos no cambian.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run lint 2>&1 | tail -20`.
