# TASK-013 (A1b) · Pulido del menú automático

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/core/autoMenu.ts` y `prototype/src/core/autoMenu.test.ts`. No leas otros archivos.

**Si una prueba falla, corrige el código: nunca cambies la aserción para que pase.**

1. **Extrae** `function tasteMatches(recipe: Recipe, label: string): boolean` (nombre o algún ingrediente contiene la etiqueta normalizada). Úsala tanto en `score` como en el cálculo del motivo; borra el código duplicado.
2. **Fallo:** el motivo cuenta gustos coincidentes, no personas. Debe contar **diners distintos** que tengan al menos un gusto `likes` confirmado que coincida (una persona con dos gustos coincidentes cuenta una vez).
3. **Texto del motivo** con plural correcto: 1 → `'Le gusta a 1 persona'`; n > 1 → `` `Le gusta a ${n} personas` ``. Actualiza la prueba que comprobaba «Le gusta a 1 persona(s)» al texto nuevo «Le gusta a 1 persona» (este cambio de aserción sí está pedido).
4. Añade la prueba: Ana con dos gustos confirmados `likes` «calabaza» y «crema», receta «Crema de calabaza» → motivo «Le gusta a 1 persona». Y otra: Ana y Leo con «calabaza» → «Le gusta a 2 personas».

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): tipos con `npm --prefix prototype run build 2>&1 | tail -20`; pruebas con `npm --prefix prototype test -- src/core/autoMenu.test.ts 2>&1 | tail -30`. Repite hasta que pasen.
