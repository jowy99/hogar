import { test, expect } from '@playwright/test'

test('crear y editar una receta con todos sus campos (AC-07)', async ({ page }) => {
  await page.goto('/#recetas')
  await page.getByRole('button', { name: 'Añadir receta' }).click()
  const sheet = page.getByRole('dialog', { name: 'Nueva receta' })
  await expect(sheet.getByLabel('Nombre', { exact: true })).toBeFocused()

  // Guardar vacío: error anunciado y foco en el campo.
  await sheet.getByRole('button', { name: 'Guardar receta' }).click()
  await expect(sheet.getByRole('alert')).toHaveText('Escribe el nombre de la receta.')
  await expect(sheet.getByLabel('Nombre', { exact: true })).toBeFocused()

  await sheet.getByLabel('Nombre', { exact: true }).fill('Crema de calabaza')
  await sheet.getByLabel('Raciones').fill('2')
  await sheet.getByLabel('Minutos').fill('35')
  await sheet.getByLabel('Nombre del ingrediente 1').fill('Calabaza')
  await sheet.getByLabel('Cantidad del ingrediente 1').fill('0,5')
  await sheet.getByLabel('Unidad del ingrediente 1').selectOption('kg')
  await sheet.getByRole('button', { name: 'Añadir ingrediente' }).click()
  await expect(sheet.getByLabel('Nombre del ingrediente 2')).toBeFocused()
  await page.keyboard.type('Cebolla')
  await sheet.getByLabel('Cantidad del ingrediente 2').fill('1')
  await sheet.getByLabel('Unidad del ingrediente 2').selectOption('unidad')
  await sheet.getByLabel('1. Paso 1').fill('Pochar la cebolla.')
  await sheet.getByRole('button', { name: 'Añadir paso' }).click()
  await expect(sheet.getByLabel('2. Paso 2')).toBeFocused()
  await page.keyboard.type('Añadir la calabaza y triturar.')
  await sheet.getByRole('button', { name: 'Guardar receta' }).click()

  await expect(page.getByRole('heading', { name: 'Crema de calabaza' })).toBeVisible()
  await expect(page.locator('main').getByText('0,5 kg')).toBeVisible()

  // Cambiar a pestaña Pasos para verificar los pasos
  await page.getByRole('button', { name: 'Pasos' }).click()
  await expect(page.locator('main').getByText('Añadir la calabaza y triturar.')).toBeVisible()

  // Volver a pestaña Ingredientes
  await page.getByRole('button', { name: 'Ingredientes' }).click()

  // Editar: más raciones y un ingrediente menos.
  await page.getByRole('button', { name: 'Editar receta' }).click()
  const edit = page.getByRole('dialog', { name: 'Editar receta' })
  await expect(edit.getByLabel('Nombre', { exact: true })).toHaveValue('Crema de calabaza')
  await edit.getByLabel('Raciones').fill('4')
  await edit.getByRole('button', { name: 'Quitar ingrediente 2' }).click()
  await edit.getByRole('button', { name: 'Guardar receta' }).click()
  await expect(page.locator('main').getByText('35 min', { exact: true })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Raciones' })).toContainText('4')

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Crema de calabaza' })).toBeVisible()
  await expect(page.locator('main').getByText('Cebolla', { exact: true })).toHaveCount(0)
})
