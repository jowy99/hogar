# TASK-013 (A1c) · Menú automático: con repetición permitida, reparte en vez de repetir siempre la misma

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/core/autoMenu.ts` y `prototype/src/core/autoMenu.test.ts` (añade pruebas al final). No leas otros archivos.

**Si una prueba falla, corrige el código: nunca cambies la aserción.**

Fallo: con `allowRepeat` con todas las recetas, cada hueco elige la de más puntuación, así que la semana sale con el mismo plato seis veces.

1. Lleva la cuenta `usedCount: Map<string, number>` (cuántas veces sale cada receta esta semana, contando `meals` existentes y propuestas ya hechas).
2. En el orden de candidatas de cada hueco, **antes** de la puntuación, ordena por `usedCount` ascendente. El resto del desempate no cambia (puntuación, minutos en comida entre semana, nombre, id). Sin `allowRepeat` el resultado no cambia, porque las usadas ya se excluyen.
3. Si la receta elegida ya estaba usada, su motivo es `'Se repite: no hay más recetas disponibles'`.
4. Pruebas nuevas:
   - 3 recetas permitidas, 6 huecos y `allowRepeat` con las 3 → cada receta sale exactamente 2 veces.
   - Con `allowRepeat`, la primera vez que sale cada receta su motivo no es el de repetición; la segunda, sí.
   - Las pruebas existentes siguen pasando sin cambios.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20`; `npm --prefix prototype test -- src/core/autoMenu.test.ts 2>&1 | tail -30`. Repite hasta que pasen.
