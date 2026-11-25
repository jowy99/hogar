# TASK-026 (Q1) · «Añadir» que se explica solo
FILES: prototype/src/App.tsx prototype/src/screens/Ask.css prototype/src/screens/Ask.tsx prototype/src/screens/CompraScreen.tsx prototype/src/screens/HoyScreen.css prototype/src/screens/HoyScreen.tsx prototype/src/screens/RecetasScreen.tsx prototype/src/screens/TareasScreen.tsx prototype/src/themes/estilos.css prototype/src/ui/GroupedSection/GroupedSection.css prototype/src/ui/GroupedSection/GroupedSection.tsx prototype/src/ui/HeaderButton/HeaderButton.tsx prototype/src/ui/SegmentedControl/SegmentedControl.css prototype/src/ui/Sheet/Sheet.tsx prototype/src/ui/TabBar/TabBar.css prototype/src/ui/TabBar/TabBar.tsx prototype/src/screens/RutinasView.css prototype/e2e/pedir.spec.ts
E2E: pedir|menú y recetas|#tareas|responsive|teclado|offline|[Cc]ompra|crear y editar|rutina|escritorio|#recetas
COMMIT: feat(añadir): botón con nombre, opciones explicadas y varias cosas a la vez
PATCH: Q1
PRE:

El parche previo ya está aplicado en el árbol y revisado por el director: no lo rehagas ni cambies su diseño. No leas `REGLAS-UI.md`, sin imágenes, git ni documentos. Haz solo:
1. `RutinasView.css`: borra la línea 1 (`.toolbar-actions{…}`), está repetida en `estilos.css`.
2. `e2e/pedir.spec.ts`, deja igual la tercera prueba y sustituye las dos primeras por:
```ts
const add = (page: Page) => page.getByRole('navigation', { name: 'Secciones' }).getByRole('button', { name: 'Añadir', exact: true }).click()

test('añadir: varias cosas escritas seguidas se reparten y nada se guarda sin confirmar (AC-24)', async ({ page }) => {
  await page.goto('/#hoy')
  await add(page)
  const sheet = page.getByRole('dialog', { name: 'Añadir', exact: true })
  await sheet.getByLabel('¿Varias cosas a la vez?').fill('Falta leche de avena y que Leo saque la basura mañana')
  await expect(sheet.getByText('Leche de avena', { exact: true })).toBeVisible()
  await expect(sheet.getByText('Sacar la basura', { exact: true })).toBeVisible()
  await expect(sheet.getByRole('button', { name: 'Añadir 2 cosas' })).toBeVisible()
  await sheet.getByRole('button', { name: 'Cancelar' }).click()
  await page.goto('/#compra')
  await expect(page.locator('main .row').getByText('Leche de avena')).toHaveCount(0)

  await add(page)
  await sheet.getByLabel('¿Varias cosas a la vez?').fill('Falta leche de avena y pan rallado')
  await sheet.getByRole('button', { name: 'Quitar Pan rallado' }).click()
  await sheet.getByRole('button', { name: 'Añadir 1 cosa' }).click()
  await expect(page.getByText('1 cosa añadida')).toBeVisible()
  await expect(page.locator('main .row').getByText('Leche de avena')).toBeVisible()
  await expect(page.locator('main .row').getByText('Pan rallado')).toHaveCount(0)
})

test('añadir: la primera opción es la de la pantalla y cada una dice para qué sirve', async ({ page }) => {
  await page.goto('/#compra')
  await add(page)
  const sheet = page.getByRole('dialog', { name: 'Añadir', exact: true })
  await expect(sheet.getByRole('listitem').first()).toContainText('Algo que falta en casa')
  await sheet.getByLabel('¿Varias cosas a la vez?').fill('cena')
  await expect(sheet.getByText('Sigue escribiendo')).toBeVisible()
  await sheet.getByLabel('¿Varias cosas a la vez?').fill('')
  await sheet.getByLabel('¿Varias cosas a la vez?').blur()
  await sheet.getByRole('button', { name: /^Compra/ }).click()
  await expect(page.getByRole('dialog', { name: 'Nuevo artículo' })).toBeVisible()
})
```
   La primera línea del archivo pasa a `import { test, expect, type Page } from '@playwright/test'`.
3. Si otra prueba falla porque ahora hay un botón «Añadir» más, NO la cambies: dilo en tu respuesta.
Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 3 líneas y la última debe ser exactamente:
ESTADO: HECHO
