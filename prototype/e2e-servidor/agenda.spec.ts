import { test, expect } from '@playwright/test'

const API = 'http://localhost:8788'
const HOGAR = '1a1a1a1a-0000-0000-0000-000000000001'
const BRUNO = 'b1b1b1b1-0000-0000-0000-000000000002'
const LEO = 'e1e1e1e1-0000-0000-0000-000000000003'
const NORA = 'e1e1e1e1-0000-0000-0000-000000000004'

// AC-11: una cuenta publica un examen para un rol y excluye a una persona concreta; esa persona no lo recibe.
test('evento para adultos excepto Leo: Bruno lo recibe, Leo y Nora no (AC-11)', async ({ page, request, browserName }) => {
  const title = `Examen de conducir ${browserName}`
  await page.goto('/#ajustes/datos')
  await page.getByText('Sincronizar ahora').click()
  await page.goto('/#hoy')
  await page.getByText('Añadir evento').click()
  const sheet = page.getByRole('dialog', { name: 'Nuevo evento' })
  await sheet.getByLabel('Título').fill(title)
  await sheet.getByRole('button', { name: 'Por rol' }).click()
  await expect(sheet.getByLabel('Adultos')).toBeChecked()
  await sheet.getByRole('group', { name: 'Excepto' }).getByLabel('Leo').check()
  await sheet.getByRole('button', { name: 'Guardar evento' }).click()
  await expect(page.locator('main').getByText(`${title}`)).toBeVisible()
  await expect(page.locator('main .row', { hasText: title })).toContainText('Adultos menos Leo')

  await page.goto('/#ajustes/datos')
  await page.getByText('Sincronizar ahora').click()
  await expect(page.locator('.front', { hasText: 'Cambios sin enviar' })).toContainText('Ninguno')

  const titles = async (account: string) => {
    const res = await request.get(`${API}/sync/pull?householdId=${HOGAR}&deviceId=e2e-${account}-${browserName}-${Date.now()}`, { headers: { 'x-test-account': account } })
    expect(res.status()).toBe(200)
    const body = (await res.json()) as { changes: { entityType: string; data: { title?: string } }[] }
    return body.changes.filter((c) => c.entityType === 'calendarEvent').map((c) => c.data.title)
  }
  expect(await titles(BRUNO)).toContain(title)
  expect(await titles(LEO)).not.toContain(title)
  expect(await titles(NORA)).not.toContain(title)
})
