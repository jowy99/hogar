# TASK-013 (Q1) · Prueba automática de responsive y objetivos táctiles

Actúas como **agente de frontend**. Crea SOLO `prototype/e2e/responsive.spec.ts`. No cambies otros archivos. No leas otros archivos salvo `prototype/e2e/offline.spec.ts` (líneas 1-25) como ejemplo de estilo.

## Qué prueba
Pantallas (por hash): `#hoy`, `#tareas`, `#menu`, `#compra`, `#recetas`, `#ajustes`.
Anchos: 320, 375, 390, 768, 1024 y 1440 px; alto 800.

Para cada ancho y pantalla (un `test` por combinación, generado con dos bucles `for`):
1. `await page.setViewportSize({ width, height: 800 })`, `await page.goto('/' + hash)` y espera a que `.large h2, .toolbar h2, h1, h2` sea visible (usa `page.locator('h1, h2').first()`).
2. **Sin desbordamiento horizontal:** `document.documentElement.scrollWidth <= window.innerWidth + 1`. Si falla, el mensaje lista hasta 5 elementos culpables: los que tengan `getBoundingClientRect().right > innerWidth + 1` y no estén dentro de un contenedor con `overflow-x: auto|scroll|hidden`, con su `tagName`, `className` y anchura. Calcúlalo dentro de `page.evaluate` y devuelve `{ sw, iw, culprits }`.
3. **Objetivos táctiles:** todos los `button, a[href], [role="button"], input[type="checkbox"], select` visibles (`offsetParent !== null` y `getBoundingClientRect().width > 0`) cuyo rectángulo mida menos de 44 px de alto o de ancho se recogen; se excluyen los que tengan un `::after` con `inset` negativo (no lo podrás detectar: en su lugar, permite 36 px o más si el elemento tiene la clase `token` en su padre o la clase `tiny`). La prueba falla y lista hasta 5 con `textContent` recortado a 20 caracteres, `aria-label` y medidas. **Solo en anchos ≤ 768.**
4. **Texto cortado:** elementos `h1, h2, h3, .mt, .t` con `scrollWidth > clientWidth + 1` y `getComputedStyle(el).textOverflow !== 'ellipsis'` → falla con su texto.

Usa `test.describe.configure({ mode: 'parallel' })`. Pon los anchos y pantallas en constantes arriba. Nada de `any`.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): tipos con `npm --prefix prototype run build 2>&1 | tail -20`; ejecuta la prueba con `npm --prefix prototype run e2e -- e2e/responsive.spec.ts --project=chromium --reporter=line 2>&1 | tail -40`. **Es normal que fallen pruebas**: sirven para encontrar fallos de la app. No cambies la app ni relajes las comprobaciones; en tu respuesta final copia el resumen de fallos.
