import { execSync } from 'node:child_process'
import { expect, test } from '@playwright/test'

// AC-18: publicar una versión nueva con cambios pendientes no descarta la cola.
test('una actualización conserva los cambios sin enviar', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/')
  await expect(page.locator('.large h2')).toBeVisible()
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)

  // Cambio local que aún no se ha enviado (no se sincroniza solo mientras no haya un evento «online» o «Sincronizar ahora»)
  const circle = page.locator('.row.task .circle').first()
  await circle.click()
  await expect(circle).toHaveAttribute('aria-pressed', 'true')
  await page.goto('/#ajustes/datos')
  const pendingRow = page.locator('.row', { hasText: 'Cambios sin enviar' }).locator('.sub')
  await expect(pendingRow).toHaveText('1')
  await page.goto('/#ajustes/acerca')
  const oldVersion = await page.locator('.row', { hasText: 'Versión' }).locator('.sub').textContent()

  // Se publica una versión nueva en la misma URL
  await new Promise((r) => setTimeout(r, 1100)) // la versión lleva la hora al segundo
  execSync('npx vite build --outDir dist-e2e', { stdio: 'ignore', env: { ...process.env, VITE_FAKE_TODAY: '2026-11-11' } })
  await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r?.update() })

  // Aparece el aviso y se actualiza
  const pill = page.locator('.update-pill.show')
  await expect(pill).toBeVisible({ timeout: 30_000 })
  await expect(pill).toContainText('Tu cambio sin enviar se conserva')
  // Esperar a la recarga que hace el service worker nuevo antes de navegar (si no, se corta la activación)
  await Promise.all([
    page.waitForEvent('load', { timeout: 20_000 }),
    pill.getByRole('button', { name: 'Actualizar' }).click(),
  ])

  // Versión nueva y la cola intacta
  // El service worker nuevo toma el control y recarga; según el navegador tarda un poco más
  const version = page.locator('.row', { hasText: 'Versión' }).locator('.sub')
  await expect.poll(async () => {
    try {
      await page.goto('/#ajustes/acerca')
      const text = await version.textContent({ timeout: 3_000 })
      return !!text && text !== oldVersion
    } catch {
      return false // la recarga del service worker puede cortar la navegación; se reintenta
    }
  }, { timeout: 30_000 }).toBe(true)
  await page.goto('/#ajustes/datos')
  await expect(page.locator('.row', { hasText: 'Cambios sin enviar' }).locator('.sub')).toHaveText('1')
  await page.goto('/')
  await expect(page.locator('.row.task .circle').first()).toHaveAttribute('aria-pressed', 'true')
})
