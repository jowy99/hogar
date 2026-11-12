# TASK-005 (F7) · Cobertura de requisitos y siguientes bloques

Actúas como **agente de frontend**. Edita SOLO `reviews/client-local.md`: añade al final una sección `## 5. Cobertura de requisitos de TASK-005 (12-11-2026)`. No cambies código. No inventes: para cada afirmación cita archivo y, si puedes, línea.

Lee, de uno en uno:
- las filas `REQ-01`, `REQ-02`, `REQ-03`, `REQ-07`, `REQ-09`, `REQ-11` y `REQ-17` de `SPEC.md`: `grep -nE "REQ-(01|02|03|07|09|11|17)" SPEC.md`;
- las pantallas `prototype/src/screens/*.tsx` (son cortas);
- las acciones exportadas de `prototype/src/state/store.ts`: `grep -n "^export const" prototype/src/state/store.ts`;
- los nombres de las E2E: `grep -rn "^test(\|  test(" prototype/e2e prototype/e2e-servidor`.

## Contenido
1. Tabla con estas columnas: `REQ`, `Criterio (AC)`, `Estado`, `Evidencia`, `Falta`.
   - `Estado`: `Hecho`, `Parcial` o `Sin empezar`.
   - `Evidencia`: pantalla, acción del store o prueba.
   - `Falta`: qué no cubre, concreto. Por ejemplo, «no hay formulario para crear o editar recetas».
2. **Siguientes bloques propuestos**: lista numerada, de menor a mayor esfuerzo, con su prueba de aceptación. Marca como «bloqueado» lo que dependa de algo no decidido:
   - REQ-17 depende del cupo y del precio (`Q-17`);
   - REQ-09 depende de las propuestas de menú (CON-04) y de la IA local (`Q-15`, `reviews/ia-local.md`).
