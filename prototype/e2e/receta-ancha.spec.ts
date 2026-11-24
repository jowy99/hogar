import { test, expect } from '@playwright/test'

for (const width of [768, 1280]) {
  test(`receta ancha: se puede cocinar a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/#recetas')
    await page.locator('main').getByText('Gazpacho andaluz').first().click()
    const cook = page.getByRole('button', { name: 'Cocinar' })
    await expect(cook).toHaveCount(1)
    await cook.click()
    await expect(page.locator('.cook')).toBeVisible()
  })
}
