# TASK-013 (E1) · Pruebas de extremo a extremo de las ampliaciones

Actúas como **agente de frontend**. Crea SOLO `prototype/e2e/ampliaciones.spec.ts`. No cambies la app. Lee solo `prototype/e2e/offline.spec.ts` (líneas 1-30) como ejemplo de estilo.

**Si una prueba falla por un fallo de la app, NO cambies la app ni relajes la prueba**: déjala fallando y explica en tu respuesta qué falla. Si falla por un selector tuyo mal escrito, corrige el selector.

Datos ficticios del prototipo: hogar de Ana, Leo y Nora; «hoy» es el miércoles 11 de noviembre de 2026. Las recetas incluyen «Gazpacho andaluz» (pasos con «5 minutos»), «Paella valenciana» y «Tortilla de patatas». Nora es alérgica a «Frutos secos».

Usa `getByRole` y `getByText` siempre que puedas. Cada prueba empieza con `await page.goto('/#…')` y espera a que se vea un encabezado.

## Pruebas
1. **Plan de limpieza (REQ-14):** `#tareas` → botón «Rutinas» → botón «Proponer horarios» → se ve el diálogo «Plan de limpieza» con al menos una fila que contiene «Pasear al perro»; **no** aparece ninguna cabecera «Lunes 9» ni «Martes 10» (días pasados); pulsar «Aplicar» cierra el diálogo; volver a abrirlo muestra «Se mantiene el plan anterior» en alguna fila.
2. **Menú automático (REQ-19):** `#menu` → «Proponer» → diálogo «Proponer semana»; pulsar el chip «Permitir repetir platos» hace que aparezca al menos una fila con casilla; pulsar el botón cuyo texto empieza por «Añadir » cierra el diálogo y la pantalla Menú ya no muestra la fila «Añadir» de esos huecos (cuenta las filas con texto «Añadir» antes y después: después hay menos).
3. **Avisos de menú (REQ-12):** `#menu` → hay un texto que contiene «avisos en el menú» o «aviso en el menú»; y un texto «ya está el lunes».
4. **Catálogo y detalle (V5, V7):** `#recetas` → escribir «pepino» en el buscador deja visible «Gazpacho andaluz» y oculta «Paella valenciana»; pulsar el chip «Postres» y luego «Todas»; abrir «Gazpacho andaluz» → se ven los botones «Ingredientes» y «Pasos» y el grupo «Raciones»; pulsar «Más raciones» cambia el número.
5. **Modo cocina (REQ-21):** detalle de «Gazpacho andaluz» → «Cocinar» → diálogo con «Paso 1 de»; «Siguiente» → «Paso 2 de»; botón «Iniciar temporizador (5 minutos)» → aparece un temporizador con «5 minutos» y un reloj `4:5\d` (usa una expresión regular); la tecla Escape cierra el diálogo.
6. **Modo súper (REQ-20):** `#compra` → chip «Por pasillos» → se ven las cabeceras «Frutas y verduras» y «Frescos»; recargar la página mantiene el chip marcado (`aria-pressed="true"`).
7. **Reparto (REQ-22):** `#tareas` → «Reparto» → se ven los nombres Ana, Leo y Nora y un texto con «min».
8. **Comidas completas (C2):** `#menu` → pulsar una fila «Añadir» → diálogo «Añadir comida» → botón «Comer fuera» → guardar con «Guardar comida» → en Menú aparece un texto «Comer fuera».

Ejecuta desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run e2e -- e2e/ampliaciones.spec.ts --project=chromium --reporter=line 2>&1 | tail -50`. Copia en tu respuesta final qué pruebas pasan y cuáles fallan, con el motivo.
