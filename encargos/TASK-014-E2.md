# TASK-014 (E2) · Actualizar pruebas e2e al rediseño «Mezcla»

Actúas como **agente de frontend**. Modifica SOLO estos cuatro archivos de `prototype/e2e/`. No cambies la app. Los cambios de interfaz son **deliberados**; las pruebas se adaptan a ellos:

1. **`menu.spec.ts`, línea 17.** Una comida nueva parte ahora de tantas raciones como comensales (3) en vez de 4; tras pulsar una vez «Más raciones» quedan 4. Cambia `'5 raciones · Sin receta'` por `'4 raciones · Sin receta'`. Si más abajo hay otras cifras de raciones que dependan de ese valor inicial, ajústalas con la misma lógica (inicial 3).
2. **`recetas.spec.ts`, ~línea 33.** Los pasos de la receta están ahora en la pestaña «Pasos». Antes de comprobar el texto de un paso, pulsa `page.getByRole('button', { name: 'Pasos' })`. Si después se comprueban ingredientes, vuelve antes a `page.getByRole('button', { name: 'Ingredientes' })`.
3. **`teclado.spec.ts`, ~línea 80.** Ya no hay un botón «Ajustes»: se abre con el botón del hogar, cuyo nombre accesible es «Hogar Ana: Al día. Abrir ajustes». Cambia la comprobación a: `for (const name of ['Añadir tarea', 'Semana']) expect([...seen]).toContain(name)` y añade `expect([...seen].some((l) => l.includes('Abrir ajustes'))).toBe(true)`.
4. **`offline.spec.ts`, función `goAjustes` (~línea 19).** Sustituye el clic en `getByRole('button', { name: 'Ajustes' })` por `page.getByRole('button', { name: /Abrir ajustes/ }).first()`. Busca en el archivo cualquier otro `name: 'Ajustes'` de un botón y cámbialo igual.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run e2e -- e2e/menu.spec.ts e2e/recetas.spec.ts e2e/teclado.spec.ts e2e/offline.spec.ts --project=chromium --reporter=line 2>&1 | tail -30`. Si alguna sigue fallando por otro motivo, **no relajes la prueba**: explica el fallo en tu respuesta.
