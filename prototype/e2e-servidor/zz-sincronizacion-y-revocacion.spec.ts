// Va la última (orden alfabético): al final quita a Ana del hogar (P-08) y el resto de pruebas la necesitan.
import { test, expect, type Page } from '@playwright/test'

const API = 'http://localhost:8788'
const HOGAR = '1a1a1a1a-0000-0000-0000-000000000001'
const ANA = 'a1a1a1a1-0000-0000-0000-000000000001'
const BRUNO = 'b1b1b1b1-0000-0000-0000-000000000002'
const LEO = 'e1e1e1e1-0000-0000-0000-000000000003'
const NORA = 'e1e1e1e1-0000-0000-0000-000000000004'

async function syncFromSettings(page: Page) {
  await page.goto('/#ajustes/datos')
  await page.getByText('Sincronizar ahora').click()
  await expect(page.locator('.front', { hasText: 'Cambios sin enviar' })).toContainText('Ninguno')
}

// El servidor vive en memoria durante toda la ejecución: cada navegador trabaja con una persona distinta.
test('perfil: un dispositivo lo envía, el servidor lo valida y otro dispositivo lo recibe; al retirar el acceso se borra la copia', async ({ browser, browserName, request }) => {
  const allergy = `Sésamo ${browserName}`
  const person = browserName === 'webkit' ? LEO : NORA

  // Dispositivo 1 (Ana): da permiso y añade una alergia.
  const ctx1 = await browser.newContext()
  const p1 = await ctx1.newPage()
  await p1.goto(`/#ajustes/perfil/${person}`)
  await p1.getByRole('button', { name: 'Dar permiso' }).click()
  await p1.getByText('Añadir alergia o dieta').click()
  await p1.getByRole('dialog', { name: 'Alergia o dieta' }).getByLabel('Alimento o dieta').fill(allergy)
  await p1.getByRole('dialog', { name: 'Alergia o dieta' }).getByLabel('Alimento o dieta').press('Enter')
  await expect(p1.getByText(allergy)).toBeVisible()
  await syncFromSettings(p1)

  // El servidor lo tiene y lo sirve a Leo (la app puede leer las restricciones, Q-09).
  const pull = await request.get(`${API}/sync/pull?householdId=${HOGAR}&deviceId=e2e-leo-${browserName}`, { headers: { 'x-test-account': LEO } })
  expect(pull.status()).toBe(200)
  const body = (await pull.json()) as { changes: { entityType: string; data: { accountId: string; restrictions: { label: string }[] } }[] }
  const profile = body.changes.find((c) => c.entityType === 'memberProfile' && c.data.accountId === person)
  expect(profile?.data.restrictions.map((r) => r.label)).toContain(allergy)
  expect(Object.keys(profile!.data)).not.toContain('version')

  // Dispositivo 2 (otra instalación de Ana): la copia inicial trae el perfil.
  const ctx2 = await browser.newContext()
  const p2 = await ctx2.newPage()
  await p2.goto('/#ajustes/datos')
  await p2.getByText('Sincronizar ahora').click()
  await p2.goto(`/#ajustes/perfil/${person}`)
  await expect(p2.getByText(allergy)).toBeVisible()

  // Solo en el último navegador: Bruno quita a Ana del hogar y su dispositivo pierde la copia (P-08).
  if (browserName === 'webkit') {
    const del = await request.delete(`${API}/households/${HOGAR}/members/${ANA}`, { headers: { 'x-test-account': BRUNO } })
    expect(del.status()).toBe(204)
    await p2.goto('/#ajustes/datos')
    // La sincronización automática lo detecta sola; no hace falta pulsar nada.
    await expect(p2.getByRole('heading', { name: 'Ya no tienes acceso a este hogar' })).toBeVisible({ timeout: 25_000 })
    await p2.reload()
    await expect(p2.getByText(allergy)).toHaveCount(0)
  }

  await ctx1.close()
  await ctx2.close()
})
