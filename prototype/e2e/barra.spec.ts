import { test, expect } from '@playwright/test'

test('barra: sin letras a la vista, con nombre para lectores de pantalla y objetivos grandes', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/#hoy')
  const bar = page.getByRole('navigation', { name: 'Secciones' })
  for (const name of ['Hoy', 'Tareas', 'Añadir', 'Menú', 'Compra']) {
    const button = bar.getByRole('button', { name, exact: true })
    const box = (await button.boundingBox())!
    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect((await button.locator('span').boundingBox())!.width).toBeLessThanOrEqual(1)
  }
  await bar.getByRole('button', { name: 'Compra', exact: true }).click()
  await expect(bar.getByRole('button', { name: 'Compra', exact: true })).toHaveAttribute('aria-current', 'page')
})
