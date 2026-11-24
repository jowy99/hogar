import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'

const API = 'http://localhost:8788'
const HOGAR = '1a1a1a1a-0000-0000-0000-000000000001'
const ANA = 'a1a1a1a1-0000-0000-0000-000000000001'
const LEO = 'e1e1e1e1-0000-0000-0000-000000000003'
const CARLA = 'c1c1c1c1-0000-0000-0000-000000000005'

// PNG de 8×8 px; la app lo comprime a JPEG antes de guardarlo.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGM4EWCDFTEMLQkAWbdVAWo82ZEAAAAASUVORK5CYII=', 'base64')

test('foto de receta: se guarda sin red en el dispositivo, se sube en dos pasos y solo la descarga quien ve la receta', async ({ page, request, browserName }) => {
  // Ana crea una receta en el servidor (desde otro dispositivo).
  const recipeId = randomUUID()
  const name = `Lentejas ${browserName}`
  const push = await request.post(`${API}/sync/push`, {
    headers: { 'x-test-account': ANA },
    data: {
      deviceId: 'e2e-otro',
      operations: [{
        operationId: randomUUID(), scopeId: HOGAR, entityId: recipeId, entityType: 'recipe', action: 'create',
        baseVersion: null, dependsOn: [], createdAt: new Date().toISOString(),
        payload: { name, servings: 4, minutes: 40, ingredients: [{ name: 'Lentejas', qty: 300, unit: 'g' }], steps: ['Cocer.'], photoIds: [] },
      }],
    },
  })
  expect(push.status()).toBe(200)

  // La app la recibe al sincronizar.
  await page.goto('/#ajustes/datos')
  await page.getByText('Sincronizar ahora').click()
  await page.goto(`/#recetas/${recipeId}`)
  await expect(page.getByRole('heading', { name })).toBeVisible()

  // Sin red: la foto se guarda en el dispositivo.
  await page.context().setOffline(true)
  await page.locator('input[type="file"]').setInputFiles({ name: 'plato.png', mimeType: 'image/png', buffer: PNG })
  await expect(page.locator('.gallery .rphoto')).toBeVisible()
  await expect(page.getByRole('img', { name: 'Pendiente de enviar' })).toHaveCount(1)

  // Con red: se sincroniza y la foto queda disponible.
  await page.context().setOffline(false)
  await page.goto('/#ajustes/datos')
  await page.getByText('Sincronizar ahora').click()
  await page.goto(`/#recetas/${recipeId}`)
  await expect(page.locator('.gallery .rphoto')).toHaveCount(1)
  await expect(page.getByRole('img', { name: 'Pendiente de enviar' })).toHaveCount(0)

  // El servidor la tiene: Leo (miembro) la descarga como JPEG; Carla (otro hogar) no.
  const attachmentId = await page.evaluate(async () => {
    const req = indexedDB.open('organizador')
    const db = await new Promise<IDBDatabase>((ok, ko) => { req.onsuccess = () => ok(req.result); req.onerror = () => ko(req.error) })
    const all = await new Promise<{ type: string; data: { id: string } }[]>((ok) => {
      const r = db.transaction('entities').objectStore('entities').getAll()
      r.onsuccess = () => ok(r.result)
    })
    db.close()
    return all.find((e) => e.type === 'attachment')!.data.id
  })
  const leo = await request.get(`${API}/attachments/${attachmentId}`, { headers: { 'x-test-account': LEO } })
  expect(leo.status()).toBe(200)
  expect(leo.headers()['content-type']).toContain('image/jpeg')
  const bytes = await leo.body()
  expect([...bytes.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff])
  const carla = await request.get(`${API}/attachments/${attachmentId}`, { headers: { 'x-test-account': CARLA } })
  expect(carla.status()).toBe(404)
})
