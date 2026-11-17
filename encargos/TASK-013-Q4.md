# TASK-013 (Q4) · Control segmentado con objetivos de 44 px

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/ui/SegmentedControl/SegmentedControl.css`. No leas otros archivos.

La prueba `e2e/responsive.spec.ts` encontró que los botones del control segmentado (Hoy/Semana, Pendientes/Hechas/Rutinas, Ingredientes/Pasos) miden 36 px de alto. El mínimo es 44.

En la regla `.segctl button{…}` cambia `min-height:36px` por `min-height:44px`. No cambies nada más (la píldora de selección se adapta sola porque usa `top:3px;bottom:3px`).

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run e2e -- e2e/responsive.spec.ts --project=chromium --reporter=line 2>&1 | tail -30`. Copia en tu respuesta cuántas pruebas fallan.
