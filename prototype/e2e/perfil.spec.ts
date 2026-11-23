import { test, expect } from '@playwright/test'

const NORA = 'e1e1e1e1-0000-0000-0000-000000000004'

test('perfil de comensal: añadir una alergia con el teclado, aceptar una sugerencia y conservarlo al recargar', async ({ page }) => {
  await page.goto('/#ajustes/comensales')
  await page.getByRole('button', { name: /Nora/ }).click()
  await expect(page).toHaveURL(new RegExp(`#ajustes/perfil/${NORA}$`))
  await expect(page.getByRole('heading', { name: 'Nora' })).toBeVisible()

  await page.getByText('Añadir alergia o dieta').click()
  const dialog = page.getByRole('dialog', { name: 'Alergia o dieta' })
  const field = dialog.getByLabel('Alimento o dieta')
  await expect(field).toBeFocused()

  // Enviar vacío muestra el error y no cierra la hoja.
  await field.press('Enter')
  await expect(dialog.getByRole('alert')).toContainText('Escribe qué no puede comer')
  await expect(field).toHaveAttribute('aria-invalid', 'true')

  await field.fill('Huevo')
  await dialog.getByRole('button', { name: 'Intolerancia' }).click()
  await dialog.getByLabel('Estricta, ni trazas').uncheck()
  await field.press('Enter')
  await expect(page.locator('main').getByText('Huevo')).toBeVisible()

  await page.getByRole('button', { name: 'Aceptar' }).click()
  await expect(page.getByText('Sugerencias de la app')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'No le gusta' })).toBeVisible()

  await page.reload()
  await expect(page.getByText('Huevo')).toBeVisible()
  await expect(page.getByText('Setas')).toBeVisible()
})
