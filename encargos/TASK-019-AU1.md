# TASK-019 (AU1) · Descripción de audiencia sin nombres repetidos ni contradictorios

Cambia SOLO `prototype/src/core/audience.ts` (función `describeAudience`, líneas 120-165) y añade pruebas al final de `prototype/src/core/audience.test.ts` (no cambies las existentes; mira sus 30 primeras líneas para ver cómo construyen miembros y audiencias).

## Problema
- Bloque «roles + accounts» (línea ~137): `audience.accounts.map(findName)` no quita a quien está en `audience.excluded` ni a la persona propietaria → «Adultos, Ana, Bob menos Bob».
- Bloque «accounts» (línea ~156): no quita a quien está en `excluded` → «Ana, Alice, Bob menos Bob».

## Cambios
1. Al principio del cuerpo de la función (antes de los bloques), calcula:
   ```ts
   const included = audience.accounts.filter((id) => !audience.excluded.includes(id))
   ```
2. Bloque roles + accounts: usa `included.filter((id) => id !== ownerId).map(findName)` en vez de `audience.accounts.map(findName)`. Si esa lista queda vacía, no añadas `', ' + accPart` (sigue al caso de solo `excluded`).
3. Bloque accounts: usa `[ownerId, ...included.filter((id) => id !== ownerId)].map(findName)`.
4. En ambos bloques, el «menos …» solo nombra a los excluidos que NO estaban en `audience.accounts` (los que sí estaban ya se han quitado de la lista): `audience.excluded.filter((id) => !audience.accounts.includes(id))`. Si queda vacío, no añadas « menos …».

## Pruebas nuevas (`describe('describeAudience: sin contradicciones', …)`)
1. Solo cuentas `[A, B]`, excluidos `[B]`, propietario A → la descripción no contiene « menos » y nombra a A una sola vez.
2. Roles adultos + cuentas `[propietario, C]` → el nombre del propietario aparece una sola vez.
3. Roles adultos + cuentas `[C]` + excluidos `[D]` (D no está en cuentas) → contiene « menos » y el nombre de D.

Comprueba con `npm --prefix prototype exec -- vitest run src/core/audience.test.ts` y `npm --prefix prototype run check`. Si una prueba existente falla, corrige el código, nunca la aserción. Resume en 5 líneas y copia la línea «Tests».
