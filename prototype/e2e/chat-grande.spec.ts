import { test, expect } from '@playwright/test'

test('chat en pantalla grande: sección de la barra lateral, atajo y conversación que se conserva', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/#compra')
  await expect(page.getByRole('heading', { name: 'Compra', exact: true })).toBeVisible()
  await page.keyboard.press('Control+k')
  const box = page.getByRole('region', { name: 'Chat', exact: true })
  await expect(box.getByLabel('Pide o apunta algo')).toBeFocused()
  await expect(page.getByRole('navigation', { name: 'Secciones' }).getByRole('button', { name: 'Chat' })).toHaveAttribute('aria-current', 'page')
  await box.getByLabel('Pide o apunta algo').fill('Falta leche de avena')
  await box.getByLabel('Pide o apunta algo').press('Enter')
  await expect(box.getByText('Leche de avena', { exact: true })).toBeVisible()
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('button', { name: 'Menú' }).click()
  await expect(box).toHaveCount(0)
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('button', { name: 'Chat' }).click()
  await expect(box.getByText('Leche de avena', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0)
})
