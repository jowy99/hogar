import { test, expect } from '@playwright/test'

// AC-07: cambiar una receta conserva lo de días pasados y avisa de cómo cambia la compra.
test('editar una receta avisa del cambio en la compra y conserva la versión del lunes', async ({ page }) => {
  await page.goto('/#recetas')
  await page.getByText('Gazpacho andaluz').click()
  await expect(page.getByRole('heading', { name: 'Gazpacho andaluz' })).toBeVisible()

  await page.getByRole('button', { name: /Editar/ }).click()
  const hoja = page.getByRole('dialog', { name: 'Editar receta' })
  await hoja.getByLabel('Raciones').fill('8')
  await page.getByRole('button', { name: 'Guardar receta' }).click()
  await expect(hoja).toBeHidden()

  // La comida de hoy (miércoles 11) ya usa la receta nueva: la compra baja a la mitad.
  await expect(page.getByText('La compra de las próximas comidas cambia')).toBeVisible()
  await page.getByRole('button', { name: 'Entendido' }).click()
  await expect(page.getByText('La compra de las próximas comidas cambia')).toHaveCount(0)

  // El gazpacho del lunes 9 se abre tal como era entonces.
  await page.goto('/#menu')
  await page.locator('.menu-list').getByText('Gazpacho andaluz').first().click()
  await expect(page.getByText('Así era la receta el lunes 9. Después se cambió.')).toBeVisible()
  await expect(page.getByRole('button', { name: /Editar/ })).toHaveCount(0)

  await page.getByRole('button', { name: 'Ver la versión actual' }).click()
  await expect(page.getByText(/Así era la receta/)).toHaveCount(0)
  await expect(page.getByRole('button', { name: /Editar/ })).toBeVisible()
})
