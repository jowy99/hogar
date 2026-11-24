import { test, expect, BrowserContext, Page } from '@playwright/test'

test.describe('offline', () => {

  async function waitForApp(page: Page) {
    await page.goto('http://localhost:4174/')
    await expect(page.locator('.large h2')).toBeVisible({ timeout: 15_000 })
  }

  async function goHoy(page: Page) {
    await page.getByRole('button', { name: 'Hoy' }).click()
  }

  async function goRecetas(page: Page) {
    await page.getByRole('button', { name: 'Menú', exact: true }).click()
    await page.getByRole('button', { name: 'Recetas', exact: true }).click()
  }

  async function goAjustes(page: Page) {
    await page.getByRole('button', { name: /Abrir ajustes/ }).first().click()
    await page.getByRole('button', { name: /Sincronización y datos/ }).click()
  }

  // Test 1: Persistencia sin red
  test('persistencia sin red', async ({ page }) => {
    await waitForApp(page)

    // 1. Marcar la primera tarea
    const firstCircle = page.locator('.row.task .circle').first()
    await firstCircle.click()
    await expect(firstCircle).toHaveAttribute('aria-pressed', 'true')

    // 2. Ir a recetas
    await goRecetas(page)
    await expect(page.locator('.large h2')).toBeVisible()

    // 3. Abrir la primera receta
    const firstRecipe = page.locator('.rcard-main').first()
    await firstRecipe.click()
    await expect(page.locator('.large h2')).toBeVisible()

    // 4. Subir foto de prueba
    const fileInput = page.locator('input[type=file]')
    await fileInput.setInputFiles('public/icons/icon-512.png')

    // 5. Esperar a que la galería muestre la imagen
    await expect(page.locator('.gallery img')).toHaveCount(1, { timeout: 10_000 })

    // 6. Desconectar y recargar
    const context: BrowserContext = page.context()
    await context.setOffline(true)
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 15_000 })

    // 7. Verificar que la foto persiste offline
    await expect(page.locator('.gallery img')).toHaveCount(1, { timeout: 10_000 })

    // 8. Ir a Hoy y verificar que la tarea sigue marcada
    await goHoy(page)
    await expect(page.locator('.large h2')).toBeVisible()
    const hoyCircle = page.locator('.row.task .circle').first()
    await expect(hoyCircle).toHaveAttribute('aria-pressed', 'true')

    // 9. Ir a Ajustes y verificar cambios sin enviar
    await goAjustes(page)
    await expect(page.locator('.large h2')).toBeVisible()
    const pendingRow = page.locator('.row', { hasText: 'Cambios sin enviar' })
    const pendingText = pendingRow.locator('.sub')
    await expect(pendingText).not.toHaveText('Ninguno', { timeout: 5_000 })

    // 10. Reconectar y sincronizar
    await context.setOffline(false)
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 15_000 })
    await expect(page.locator('.large h2')).toBeVisible()

    // 11. Clic en "Sincronizar ahora"
    const syncBtn = page.locator('.row', { hasText: 'Sincronizar ahora' }).locator('.front')
    await syncBtn.click()

    // 12. Esperar a que los cambios se sincronicen (timeout 15s)
    await expect(pendingText).toHaveText('Ninguno', { timeout: 15_000 })
  })

  // Test 2: La cola sobrevive a recargas con el service worker
  test('la cola sobrevive a recargas con el service worker', async ({ page }) => {
    await waitForApp(page)

    // 1. Crear una tarea "Prueba E2E" con la hoja
    const newTaskBtn = page.getByRole('button', { name: 'Añadir tarea' })
    await newTaskBtn.click()

    // 2. Esperar a que el diálogo esté abierto
    const dialog = page.getByRole('dialog')
    await expect(dialog).toHaveClass(/open/)

    // 3. Escribir título
    const titleInput = page.locator('#nt-title')
    await titleInput.fill('Prueba E2E')

    // 4. Confirmar
    const addBtn = page.getByRole('button', { name: 'Guardar tarea' })
    await addBtn.click()

    // 5. Esperar a que la tarea aparezca en la lista
    await expect(page.locator('.row.task', { hasText: 'Prueba E2E' })).toBeVisible({ timeout: 10_000 })

    // 6. Esperar service worker ready
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.ready
        void regs
      }
    }, [])

    // 7. Recargar dos veces
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 15_000 })
    await expect(page.locator('.large h2')).toBeVisible()
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 15_000 })
    await expect(page.locator('.large h2')).toBeVisible()

    // 8. Verificar que la tarea "Prueba E2E" aparece en Hoy
    await expect(page.locator('.row.task', { hasText: 'Prueba E2E' })).toBeVisible({ timeout: 10_000 })

    // 9. Ir a Ajustes y verificar cambios sin enviar
    await goAjustes(page)
    await expect(page.locator('.large h2')).toBeVisible()
    const pendingRow2 = page.locator('.row', { hasText: 'Cambios sin enviar' })
    const pendingText2 = pendingRow2.locator('.sub')
    await expect(pendingText2).not.toHaveText('Ninguno', { timeout: 5_000 })
  })

})
