import { test, expect, type Page } from '@playwright/test'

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

test('menú y recetas comparten pestaña y se alternan con el selector', async ({ page }) => {
  await page.goto('/#menu')
  const tabs = page.getByRole('navigation', { name: 'Secciones' })
  await expect(tabs.getByRole('button', { name: 'Menú' })).toHaveAttribute('aria-current', 'page')
  await page.getByRole('button', { name: 'Recetas', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Recetas', exact: true })).toBeVisible()
  await expect(tabs.getByRole('button', { name: 'Menú' })).toHaveAttribute('aria-current', 'page')
  await page.getByRole('button', { name: 'Semana', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Menú', exact: true })).toBeVisible()
})
