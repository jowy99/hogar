# TASK-006 (R3b) · Pruebas de rutinas y relevos en el servidor

Actúas como **agente de backend**. Crea SOLO `server/test/swaps.test.ts`. **No toques el código del servidor.**

**Si una prueba falla, no cambies la aserción para que pase:** déjala fallando y explica en tu respuesta final qué esperabas y qué devolvió el servidor.

Copia el estilo de `server/test/suggestions.test.ts`: lee solo sus primeras 60 líneas (helpers `makeOp`, `push` y la siembra). Usa `node:test` y `node:assert/strict`.

## Datos
- Hogar `1a1a1a1a-0000-0000-0000-000000000001`.
- Cuentas:
  - Ana `a1a1a1a1-0000-0000-0000-000000000001` (admin);
  - Leo `e1e1e1e1-0000-0000-0000-000000000003` (adult);
  - Nora `e1e1e1e1-0000-0000-0000-000000000004` (minor);
  - Carla `c1c1c1c1-0000-0000-0000-000000000005` (de otro hogar).
- Rutina sembrada por Ana con `POST /sync/push` (`entityType: 'routine'`, `action: 'create'`, `baseVersion: null`):
  ```json
  { "title": "Cocinar la cena", "durationMin": 60, "startDate": "2026-11-09",
    "recurrence": { "every": "week", "interval": 1, "weekdays": [0,1,2,3,4] },
    "assignment": { "mode": "rotating", "people": [ANA, LEO] }, "window": null, "active": true }
  ```
  Con ella, el lunes 9 es de Ana, el martes 10 de Leo, el miércoles 11 de Ana y el jueves 12 de Leo. La rutina queda en versión 1.
- Un relevo (`entityType: 'swap'`) tiene este `payload`: `{ occurrence: { routineId, date }, from, to, acceptedByFrom, acceptedByTo, compensation, status, basedOnVersion: 1 }`.
  - Crearlo: `action 'create'`, `status 'proposed'`, `acceptedByFrom true`, `acceptedByTo false`.
  - Actualizarlo: `action 'update'` con `baseVersion` igual a la versión actual del relevo (1 al principio) y el `payload` completo.

## Casos (una prueba por número; cada una con base nueva `openDb()` + `seed`)
1. Nora crea una rutina → `rejected FORBIDDEN`. Ana crea una rutina con Carla en `people` → `rejected VALIDATION_FAILED`.
2. **AC-10, relevo sin deuda:**
   - Leo propone ceder el martes 10 a Ana → `applied`;
   - Ana actualiza con `acceptedByTo true` y `status 'confirmed'` → `applied`;
   - un `GET /sync/pull?householdId=…&deviceId=d1` como Leo incluye el relevo con `status 'confirmed'`.
3. Leo propone el 10; Leo intenta actualizarlo él mismo con `acceptedByTo true` → `rejected FORBIDDEN`.
4. Ana propone ceder el martes 10, que es de Leo (`from` Ana, `to` Leo) → `rejected VALIDATION_FAILED`.
5. **Intercambio:**
   - Leo propone el 10 a Ana con `compensation: { routineId, date: '2026-11-11' }` (el miércoles es de Ana) → `applied`;
   - Ana confirma → `applied`.
6. Leo propone el 10 y Ana intenta cancelarlo (`status 'cancelled'`) → `rejected FORBIDDEN`. Después Leo lo cancela → `applied`.
7. Leo propone el 10; Ana intenta borrarlo (`action 'delete'`, `baseVersion` 1, `payload {}`) → `rejected FORBIDDEN`.
8. **Turno que ya cambió:**
   - Leo propone ceder el 10 a Ana (relevo A); Leo propone también el 10 a Nora (relevo B), los dos `applied`;
   - Ana confirma A → `applied`;
   - Nora intenta confirmar B → `rejected VALIDATION_FAILED`, porque el turno ya no es de Leo.

En `server/`, ejecuta `npm test`. Si algo falla, explica por qué; no cambies aserciones.
