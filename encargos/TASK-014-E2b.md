# TASK-014 (E2b) · Dos pruebas e2e más al día con el catálogo y el detalle de recetas

Actúas como **agente de frontend**. Modifica SOLO `prototype/e2e/offline.spec.ts` y `prototype/e2e/recetas.spec.ts`. No cambies la app.

Cambios de interfaz deliberados:
- El catálogo de Recetas ya no usa filas de lista: cada receta es una tarjeta cuyo botón principal tiene la clase `rcard-main` y contiene el nombre.
- El detalle ya no tiene el subtítulo «N raciones · M min»: el tiempo está en la tesela «Tiempo» (texto «35 min») y las raciones en el selector «Raciones» (número visible y botones «Menos raciones» / «Más raciones»).

1. **`offline.spec.ts`, ~línea 37:** sustituye el localizador `.row.link .front` por `page.locator('.rcard-main').first()`.
2. **`recetas.spec.ts`, ~línea 48:** sustituye la comprobación de `'4 raciones · 35 min'` por dos: `await expect(page.locator('main').getByText('35 min', { exact: true })).toBeVisible()` y `await expect(page.getByRole('group', { name: 'Raciones' })).toContainText('4')`. Revisa el resto del archivo por otras comprobaciones del subtítulo antiguo y adáptalas igual.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run e2e -- e2e/offline.spec.ts e2e/recetas.spec.ts --project=chromium --reporter=line 2>&1 | tail -30`. Si falla por otro motivo, **no relajes la prueba**: explícalo.
