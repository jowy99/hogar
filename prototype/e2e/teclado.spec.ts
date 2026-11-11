import { test, expect, Page } from '@playwright/test'

test.describe('teclado', () => {

  async function waitForApp(page: Page) {
    await page.goto('http://localhost:4173/')
    await expect(page.locator('.large h2')).toBeVisible({ timeout: 15_000 })
  }

  // Test 3: Teclado
  test('navegación por teclado', async ({ page }) => {
    await waitForApp(page)

    // 1. Pulsar Tab hasta que el elemento activo sea una fila de tarea (.front dentro de .row.task)
    let focusedRow = false
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press('Tab')
      focusedRow = await page.evaluate(() => {
        const el = document.activeElement
        return el !== null && el.classList.contains('front') && el.closest('.row.task') !== null
      })
      if (focusedRow) break
    }
    expect(focusedRow).toBe(true)

    // 2. Mover el foco al botón círculo y verificar
    const circle = page.locator('.row.task .circle').first()
    await circle.focus()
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

    // 8. Re-abrir la hoja con el botón "Nueva tarea"
    const newTaskBtn = page.getByRole('button', { name: 'Nueva tarea' })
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
