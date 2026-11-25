import { test, expect, type Page } from '@playwright/test'

const chat = async (page: Page) => {
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('button', { name: 'Chat', exact: true }).click()
  return page.getByRole('region', { name: 'Chat', exact: true })
}

test('chat: lo escrito se reparte en propuestas y nada se guarda sin confirmar (AC-24)', async ({ page }) => {
  await page.goto('/#hoy')
  const box = await chat(page)
  await box.getByLabel('Pide o apunta algo').fill('Falta leche de avena y que Leo saque la basura mañana')
  await box.getByRole('button', { name: 'Enviar' }).click()
  await expect(box.getByText('Leche de avena', { exact: true })).toBeVisible()
  await expect(box.getByText('Sacar la basura', { exact: true })).toBeVisible()
  await box.getByRole('button', { name: 'Descartar' }).click()
  await expect(box.getByText('De acuerdo, no añado nada.')).toBeVisible()
  await box.getByRole('button', { name: 'Cerrar el chat' }).click()
  await page.goto('/#compra')
  await expect(page.locator('main .row').getByText('Leche de avena')).toHaveCount(0)

  await chat(page)
  await box.getByLabel('Pide o apunta algo').fill('Falta leche de avena y pan rallado')
  await box.getByLabel('Pide o apunta algo').press('Enter')
  await box.getByRole('button', { name: 'Quitar Pan rallado' }).click()
  await box.getByRole('button', { name: 'Añadir', exact: true }).click()
  await expect(box.getByText('Hecho. Esto es lo que he añadido:')).toBeVisible()
  await box.getByRole('button', { name: 'Cerrar el chat' }).click()
  await page.goto('/#compra')
  await expect(page.locator('main .row').getByText('Leche de avena')).toBeVisible()
  await expect(page.locator('main .row').getByText('Pan rallado')).toHaveCount(0)
})

test('chat: una pregunta se contesta con lo que sabe hacer y Escape lo cierra', async ({ page }) => {
  await page.goto('/#hoy')
  const box = await chat(page)
  await box.getByRole('button', { name: 'Apuntar lo que falta' }).click()
  await expect(box.getByLabel('Pide o apunta algo')).toHaveValue('Falta ')
  await box.getByLabel('Pide o apunta algo').fill('¿Qué tiempo hace?')
  await box.getByLabel('Pide o apunta algo').press('Enter')
  await expect(box.getByText('Solo puedo ayudarte con tu casa')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(box).toBeHidden()
  await expect(page.getByRole('navigation', { name: 'Secciones' })).toBeVisible()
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
