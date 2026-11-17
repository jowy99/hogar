import { test, expect } from '@playwright/test'

test('menú manual: añadir varias comidas, mover una y conservar el resto y los huecos (AC-02)', async ({ page }) => {
  await page.goto('/#menu')
  const domingo = page.locator('section', { has: page.getByRole('heading', { name: /Domingo 15/ }) })
  await expect(domingo.getByRole('button', { name: /Comida.*Añadir/ })).toBeVisible()

  // Añadir una comida sin receta en el hueco de la comida del domingo.
  await domingo.getByRole('button', { name: /Comida.*Añadir/ }).click()
  const sheet = page.getByRole('dialog', { name: 'Añadir comida' })
  await sheet.getByRole('button', { name: 'Guardar comida' }).click()
  await expect(sheet.getByRole('alert')).toHaveText('Elige una receta o escribe qué se come.')
  await sheet.getByLabel('Qué se come').fill('Cocido madrileño')
  await sheet.getByRole('button', { name: 'Más raciones' }).click()
  await sheet.getByRole('button', { name: 'Guardar comida' }).click()
  await expect(domingo.getByText('Comida · Cocido madrileño')).toBeVisible()
  await expect(domingo.getByText('4 raciones · Sin receta')).toBeVisible()

  // Añadir la cena del domingo con receta.
  await domingo.getByRole('button', { name: /Cena.*Añadir/ }).click()
  const cena = page.getByRole('dialog', { name: 'Añadir comida' })
  await cena.getByLabel('Receta').selectOption({ label: 'Tortilla de patatas' })
  await cena.getByRole('button', { name: 'Guardar comida' }).click()
  await expect(domingo.getByText('Cena · Tortilla de patatas')).toBeVisible()

  // Mover el cocido a un hueco ocupado avisa; al sábado (libre) se mueve.
  await domingo.getByText('Comida · Cocido madrileño').click()
  const mover = page.getByRole('dialog', { name: 'Cambiar comida' })
  await mover.getByRole('button', { name: 'Cena', exact: true }).click()
  await mover.getByRole('button', { name: 'Guardar comida' }).click()
  await expect(mover.getByRole('alert')).toContainText('Ese hueco ya tiene «Tortilla de patatas»')
  await mover.getByRole('button', { name: 'Comida', exact: true }).click()
  await mover.getByLabel('Día').selectOption({ label: 'Sábado 14' })
  await mover.getByRole('button', { name: 'Guardar comida' }).click()

  // El resto se conserva y el hueco que queda vuelve a ofrecer «Añadir».
  const sabado = page.locator('section', { has: page.getByRole('heading', { name: /Sábado 14/ }) })
  await expect(sabado.getByText('Comida · Cocido madrileño')).toBeVisible()
  await expect(domingo.getByRole('button', { name: /Comida.*Añadir/ })).toBeVisible()
  await expect(domingo.getByText('Cena · Tortilla de patatas')).toBeVisible()
  await expect(page.getByText('Comida · Paella valenciana').first()).toBeVisible()

  await page.reload()
  await expect(sabado.getByText('Comida · Cocido madrileño')).toBeVisible()
  await expect(domingo.getByText('Cena · Tortilla de patatas')).toBeVisible()
})
