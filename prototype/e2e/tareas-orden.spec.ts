import { test, expect } from '@playwright/test'

// Los turnos de rutina van en su día, no al final de la lista (hoy es 2026-11-11 en las pruebas).
test('Tareas: el turno de hoy va antes que las tareas de días siguientes', async ({ page }) => {
  await page.goto('/#tareas')
  const ana = page.locator('section.gsec', { has: page.getByRole('heading', { name: 'Ana', exact: true }) })
  await expect(ana.locator('.row', { hasText: 'Cocinar la cena' }).first()).toBeVisible()
  const titles = await ana.locator('.row').allTextContents()
  const turno = titles.findIndex((t) => t.includes('Cocinar la cena') && t.includes('Hoy'))
  const domingo = titles.findIndex((t) => t.includes('Dom 15 nov'))
  expect(turno).toBeGreaterThanOrEqual(0)
  expect(domingo).toBeGreaterThanOrEqual(0)
  expect(turno).toBeLessThan(domingo)
})
