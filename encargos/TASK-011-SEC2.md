# TASK-011 (SEC2) · Audiencias mal formadas: rechazar y no romper el pull (auditoría S-02)

Actúas como **agente de backend**. Modifica SOLO `server/src/access.ts`, `server/src/sync/push.ts` (solo en los dos puntos indicados) y `server/test/access.test.ts` (añade pruebas al final). Lee `access.ts` entero; de `push.ts` lee solo las líneas 170-185 y 330-345; de `access.test.ts` las 30 primeras y las 20 últimas.

**Si una prueba falla, corrige el código: nunca cambies la aserción.**

Problema (auditoría S-02, alta): el payload de task, calendarEvent, recipe, meal y shoppingItem no se valida. Un menor crea un `shoppingItem` con `audience: { household: true }` (sin `excluded`, `roles`…). `canSee` hace `audience.excluded.includes(…)` sobre `undefined`, lanza `TypeError` y **el pull devuelve 500 a todo el hogar** de forma persistente.

1. **`access.ts`**: añade y exporta
```ts
export function isValidAudience(a: unknown): a is Audience
```
   que exige un objeto con exactamente estas claves y tipos: `household` boolean, `onlyMe` boolean, `roles` array de `'admin' | 'adult' | 'minor'`, `accounts` array de strings, `excluded` array de strings (sin otras claves). Usa el tipo `Audience` que ya use el archivo; si no existe, decláralo con esas cinco claves.
2. **`canSee` falla cerrado**: justo después de `if (!entity.data.audience) return true;`, añade `if (!isValidAudience(entity.data.audience)) return false;` (el dueño ya ha pasado arriba; nadie más ve un elemento con audiencia rota y el pull no se cae).
3. **`push.ts`, rechazo al crear y al actualizar**: en `case 'create'` (antes de la llamada a `canWrite`, línea ~178) y en el `update` (antes de `canSee`, línea ~335, comprobando el **payload nuevo**), añade:
```ts
const pl = payload as Record<string, unknown>
if ('audience' in pl && pl.audience !== undefined && !isValidAudience(pl.audience)) {
  return { status: 'rejected', code: 'VALIDATION_FAILED' };
}
```
   Importa `isValidAudience` de `'../access.ts'` (mira cómo importa ya `canSee`).
4. **Pruebas nuevas** en `access.test.ts`:
   - `isValidAudience` acepta `{ household: false, roles: [], accounts: [], excluded: [], onlyMe: true }` y rechaza `{ household: true }`, `null`, `{ …válida, extra: 1 }` y `roles: ['jefe']`.
   - `canSee` con audiencia `{ household: true }` (incompleta): el dueño la ve; otro miembro no; **no lanza**.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix server test 2>&1 | tail -15` y `npm --prefix server run typecheck 2>&1 | tail -10`. Repite hasta que pasen.
