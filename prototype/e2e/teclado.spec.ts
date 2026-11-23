import { test, expect, Page } from '@playwright/test'

test.describe('teclado', () => {

  async function waitForApp(page: Page) {
    await page.goto('http://localhost:4174/')
    await expect(page.locator('.large h2')).toBeVisible({ timeout: 15_000 })
  }

  // Test 3: Teclado
  test('navegación por teclado', async ({ page }) => {
    await waitForApp(page)

    // 1. Tab debe llegar a la casilla de una tarea (también en WebKit/Safari)
    let onCircle = false
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab')
      onCircle = await page.evaluate(() => document.activeElement?.classList.contains('circle') ?? false)
      if (onCircle) break
    }
    expect(onCircle).toBe(true)
    const circle = page.locator('.circle:focus')
    await expect(circle).toHaveAttribute('aria-pressed', 'false')

    // 2. Shift+F10 desde la casilla abre el menú contextual de la fila
    await page.keyboard.press('Shift+F10')
    await expect(page.locator('.ctx.open')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('.ctx.open')).toHaveCount(0)
    await expect(circle).toBeFocused()

    // 3. Pulsar Espacio para marcar la tarea como hecha
    await page.keyboard.press('Space')
    await expect(circle).toHaveAttribute('aria-pressed', 'true')

    // 4. Desmarcar con teclado: Espacio de nuevo
    await page.keyboard.press('Space')
    await expect(circle).toHaveAttribute('aria-pressed', 'false')

    // 5. Abrir el menú contextual con clic derecho en la fila
    await page.locator('.row.task').first().click({ button: 'right' })

    // 6. Comprobar menú abierto
    await expect(page.locator('.ctx.open')).toBeVisible({ timeout: 5_000 })

    // 7. Cerrar menú con Escape
    await page.keyboard.press('Escape')
    await expect(page.locator('.ctx.open')).not.toBeVisible()

    // 8. Re-abrir la hoja con el botón "Añadir tarea"
    const newTaskBtn = page.getByRole('button', { name: 'Añadir tarea' })
    await newTaskBtn.focus()
    await page.keyboard.press('Enter')

    // 9. Comprobar diálogo abierto
    const dialog = page.getByRole('dialog')
    await expect(dialog).toHaveClass(/open/)

    // 10. Cerrar haciendo clic en el fondo del diálogo
    await page.locator('.sheet-bg.open').click()

    // 11. Verificar que ya no tiene clase open
    await expect(dialog).not.toHaveClass(/open/)
  })

})

test('Tab recorre los botones principales (también en Safari/WebKit)', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.large h2')).toBeVisible()
  const seen = new Set<string>()
  for (let i = 0; i < 70; i++) {
    await page.keyboard.press('Tab')
    const label = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null
      return el?.getAttribute('aria-label') ?? el?.textContent?.trim() ?? ''
    })
    seen.add(label)
  }
  for (const name of ['Añadir tarea con detalles', 'Semana']) expect([...seen]).toContain(name)
  expect([...seen].some((l) => l.includes('Abrir ajustes'))).toBe(true)
  expect([...seen].some((l) => l.includes('Tareas'))).toBe(true)
})
