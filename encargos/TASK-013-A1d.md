# TASK-013 (A1d) · Menú automático: la excepción de repetir no excluye al resto

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/core/autoMenu.ts` y `prototype/src/core/autoMenu.test.ts` (añade pruebas al final). No leas otros archivos.

**Si una prueba falla, corrige el código: nunca cambies la aserción.**

Fallo: el filtro de candidatas es hoy
```ts
const available = allowedRecipes.filter((r) =>
  allowRepeat.length > 0 ? allowRepeatSet.has(r.id) : (usedCount.get(r.id) ?? 0) === 0,
```
Con `allowRepeat = [tortilla]` (una excepción concreta, como «sopa martes y jueves»), **solo** la tortilla se puede elegir y las demás recetas desaparecen. La regla correcta: una receta es candidata si **no se ha usado** esta semana **o** si está en `allowRepeat`.

1. Cambia el filtro a `(usedCount.get(r.id) ?? 0) === 0 || allowRepeatSet.has(r.id)`.
2. Prueba nueva: 4 recetas permitidas (A, B, C, D), 6 huecos y `allowRepeat: [A]` → aparecen las 4, B, C y D una vez cada una y A tres veces.
3. Prueba nueva: `allowRepeat` vacío o ausente → ninguna receta se repite.
4. Las pruebas existentes siguen pasando sin cambios.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20`; `npm --prefix prototype test -- src/core/autoMenu.test.ts 2>&1 | tail -30`. Repite hasta que pasen.
