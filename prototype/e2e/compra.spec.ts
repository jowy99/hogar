import { test, expect } from '@playwright/test'

test('compra prevista desde el menú: muestra el impacto, conserva lo manual y marca lo dudoso (AC-03)', async ({ page }) => {
  await page.goto('/#compra')
  await expect(page.getByRole('heading', { name: 'Compra', exact: true })).toBeVisible()
  await expect(page.getByText('Detergente lavavajillas')).toBeVisible()

  await page.getByRole('button', { name: 'Actualizar desde el menú' }).click()
  const sheet = page.getByRole('dialog', { name: 'Compra prevista' })
  await expect(sheet.getByRole('heading', { name: 'Se añade' })).toBeVisible()
  await expect(sheet.getByText('Lo que añadiste a mano y lo ya comprado no cambia.')).toBeVisible()
  await expect(sheet.getByText('Detergente lavavajillas')).toHaveCount(0)
  await sheet.getByRole('button', { name: 'Aplicar cambios' }).click()

  await expect(page.getByText(/^Según el menú/)).toHaveCount(0)
  await expect(page.locator('main .row').getByText('Arroz bomba')).toBeVisible()
  await expect(page.getByText(/Revisar: Cantidad orientativa/).first()).toBeVisible()
  await expect(page.getByText('Detergente lavavajillas')).toBeVisible()

  // Aplicado: la compra queda al día y sobrevive a la recarga.
  await page.reload()
  await page.getByRole('button', { name: 'Actualizar desde el menú' }).click()
  await expect(page.getByRole('dialog', { name: 'Compra prevista' }).getByText('La compra ya está al día con el menú.')).toBeVisible()
})

test('compra: añadir varios artículos sin cerrar la hoja', async ({ page }) => {
  await page.goto('/#compra')
  await page.getByRole('button', { name: 'Añadir artículo' }).first().click()
  const sheet = page.getByRole('dialog', { name: 'Nuevo artículo' })
  await sheet.locator('#ni-name').fill('Café')
  await sheet.locator('#ni-name').press('Enter')
  await expect(sheet.getByRole('status')).toContainText('1 añadido: Café')
  await expect(sheet.locator('#ni-name')).toBeFocused()
  await sheet.locator('#ni-name').fill('Harina')
  await sheet.getByRole('button', { name: 'Añadir', exact: true }).click()
  await expect(sheet.getByRole('status')).toContainText('2 añadidos: Café, Harina')
  await sheet.getByRole('button', { name: 'Añadir', exact: true }).click()
  await expect(sheet.getByRole('alert')).toContainText('Escribe qué hay que comprar')
  await sheet.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.locator('main .row').getByText('Café')).toBeVisible()
  await expect(page.locator('main .row').getByText('Harina')).toBeVisible()
})
