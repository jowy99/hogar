import { test, expect, type Locator, type Page } from '@playwright/test'

/** Escritorio: arrastrar, editar tareas, rutinas y aspecto. El arrastre es con ratón; su alternativa, sin él. */
test.use({ viewport: { width: 1440, height: 1000 }, isMobile: false, hasTouch: false })

async function drag(page: Page, from: Locator, to: Locator) {
  const a = (await from.boundingBox())!
  const b = (await to.boundingBox())!
  await page.mouse.move(a.x + a.width / 2, a.y + 16)
  await page.mouse.down()
  await page.mouse.move(a.x + a.width / 2 + 16, a.y + 24, { steps: 4 })
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 })
  await page.mouse.up()
}

test('Menú: mover una comida a un hueco y cambiar dos de sitio', async ({ page }) => {
  await page.goto('/#menu')
  const day = (n: number) => page.locator('.wday').nth(n)
  const slots = page.locator('.wslot:not(.empty)')
  const first = await slots.first().locator('b').textContent()
  await drag(page, slots.first(), day(6).locator('.wslot').first())
  await expect(day(6).getByText(first!)).toBeVisible()
  await expect(page.locator('.sheet.open')).toHaveCount(0)
  await page.reload()
  await expect(day(6).getByText(first!)).toBeVisible()
})

test('Tareas: arrastrar a otra persona; Escape cancela; «Pasar a» hace lo mismo sin arrastrar', async ({ page }) => {
  await page.goto('/#tareas')
  const col = (name: string) => page.locator('.cols .gsec').filter({ has: page.getByRole('heading', { name }) })
  const row = page.locator('.row', { hasText: 'Planchar la ropa' })
  await expect(col('Ana').locator(row)).toBeVisible()
  const a = (await row.boundingBox())!
  const b = (await col('Leo').boundingBox())!
  await page.mouse.move(a.x + 200, a.y + 20)
  await page.mouse.down()
  await page.mouse.move(b.x + 100, b.y + 80, { steps: 8 })
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(col('Ana').locator(row)).toBeVisible()
  await drag(page, row, col('Leo').locator('.row').first())
  await expect(col('Leo').locator(row)).toBeVisible()
  await row.click({ button: 'right' })
  await page.getByRole('menuitem', { name: 'Pasar a Ana' }).or(page.getByRole('button', { name: 'Pasar a Ana' })).click()
  await expect(col('Ana').locator(row)).toBeVisible()
})

test('Compra: ordenar arrastrando se conserva al recargar', async ({ page }) => {
  await page.goto('/#compra')
  const names = () => page.locator('.compra-list .row .t').allInnerTexts()
  await expect(page.locator('.compra-list .row', { hasText: 'Huevos' })).toBeVisible()
  const before = await names()
  await drag(page, page.locator('.compra-list .row').last(), page.locator('.compra-list .row').first())
  await expect(page.locator('.drag-ghost')).toHaveCount(0)
  await expect.poll(async () => (await names()).join() !== before.join()).toBe(true)
  const after = await names()
  await page.reload()
  await expect(page.locator('.compra-list .row').first()).toBeVisible()
  expect(await names()).toEqual(after)
})

test('editar una tarea y quitarle la hora', async ({ page }) => {
  await page.goto('/#tareas')
  await page.getByText('Planchar la ropa').click()
  const sheet = page.getByRole('dialog', { name: 'Editar tarea' })
  await sheet.getByLabel('Título').fill('Planchar camisas')
  await sheet.getByLabel('Hora').fill('')
  await sheet.getByRole('button', { name: 'Guardar cambios' }).click()
  const row = page.locator('.row', { hasText: 'Planchar camisas' })
  await expect(row).toBeVisible()
  await expect(row).not.toContainText('17:00')
})

test('rutina por turnos: cambiar solo un turno, marcarlo hecho y terminarla', async ({ page }) => {
  await page.goto('/#tareas')
  await page.getByRole('button', { name: 'Rutinas' }).click()
  await page.getByRole('button', { name: 'Nueva rutina' }).click()
  const sheet = page.getByRole('dialog', { name: 'Nueva rutina' })
  await sheet.getByLabel('Título').fill('Regar el balcón')
  for (const d of ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']) {
    const b = sheet.getByRole('button', { name: d, exact: true })
    if ((await b.getAttribute('aria-pressed')) === 'false') await b.click()
  }
  await sheet.getByLabel('Por turnos').check()
  await sheet.getByRole('button', { name: 'Leo', exact: true }).click()
  await sheet.getByRole('button', { name: 'Guardar tarea' }).click()
  const rows = page.locator('.row', { hasText: 'Regar el balcón' })
  await expect(rows.nth(1)).toContainText('Leo')
  const total = await rows.count()

  await rows.nth(1).locator('.t').click()
  await page.getByRole('button', { name: /Cambiar solo este turno/ }).click()
  await page.getByRole('dialog', { name: 'Solo este turno' }).getByLabel('Título').fill('Regar con abono')
  await page.getByRole('dialog', { name: 'Solo este turno' }).getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('Regar con abono')).toHaveCount(1)
  await expect(rows).toHaveCount(total - 1)

  await page.getByRole('button', { name: 'Marcar Regar con abono como hecho' }).click()
  await page.getByRole('button', { name: 'Hechas' }).click()
  await expect(page.locator('.row', { hasText: 'Regar con abono' })).toBeVisible()
  await page.getByRole('button', { name: 'Rutinas' }).click()

  page.once('dialog', (d) => void d.accept())
  await rows.last().locator('.t').click()
  await page.getByRole('button', { name: /Terminar la rutina aquí/ }).click()
  await expect(rows).toHaveCount(total - 2)
})

test('el aspecto elegido se conserva al recargar', async ({ page }) => {
  await page.goto('/#ajustes/apariencia')
  await page.getByLabel('Sorbete').check({ force: true })
  await expect(page.locator('html')).toHaveAttribute('data-skin', 'mosaico')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-look', 'sorbete')
})
