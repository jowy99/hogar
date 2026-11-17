# TASK-013 (Q5) · La prueba de responsive revisa también vistas de detalle y desbordes dentro de tarjetas

Actúas como **agente de frontend**. Modifica SOLO `prototype/e2e/responsive.spec.ts`. No cambies la app. Lee el archivo completo (unas 125 líneas) antes de editar.

1. **Más vistas.** Además de las 6 pantallas por hash, añade dos vistas que se abren navegando:
   - `detalle-receta`: `page.goto('/#recetas')`, espera, y pulsa `page.locator('.rcard-main').first()`.
   - `rutinas`: `page.goto('/#tareas')` y pulsa `page.getByRole('button', { name: 'Rutinas' })`.
   Organízalo con una lista `VIEWS: { name: string; open: (page: Page) => Promise<void> }[]` que incluya también las 6 pantallas por hash (su `open` hace `page.goto('/' + hash)`), y genera las pruebas recorriendo `VIEWS` × anchos.
2. **Desborde dentro de contenedores.** Nueva comprobación (todos los anchos): para cada elemento visible que coincida con `.stat, .rcard, .group, .meal4, .banner, .bactions`, busca descendientes visibles cuyo rectángulo se salga del contenedor más de 1 px por la derecha o por la izquierda (`child.right > box.right + 1 || child.left < box.left - 1`). Ignora los descendientes dentro de un elemento con `overflow-x` `auto` o `scroll` que esté dentro del contenedor. Falla listando hasta 5: clase del contenedor, etiqueta y clase del hijo, y cuántos píxeles sobresale.
3. No relajes ninguna comprobación existente.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run e2e -- e2e/responsive.spec.ts --project=chromium --reporter=line 2>&1 | tail -40`. **Es normal que falle alguna**: su función es encontrar fallos. Copia en tu respuesta final la lista de fallos (vista, ancho y culpables).
