import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'

const API = 'http://localhost:8788'
const HOGAR = '1a1a1a1a-0000-0000-0000-000000000001'
const ANA = 'a1a1a1a1-0000-0000-0000-000000000001'
const NORA = 'e1e1e1e1-0000-0000-0000-000000000004'

// AC-09: un miembro propone dos platos; quien aprueba acepta uno; la otra propuesta, sobre una comida que cambió, requiere revisión.
test('sugerencias de menú: Nora propone dos platos, Ana acepta uno y el otro pide revisión (AC-09)', async ({ page, request, browserName }) => {
  const mealId = randomUUID()
  const lentejas = `Lentejas ${browserName}`
  const date = browserName === 'webkit' ? '2026-11-15' : '2026-11-14'
  const op = (accountId: string, entityId: string, entityType: string, payload: object) =>
    request.post(`${API}/sync/push`, {
      headers: { 'x-test-account': accountId },
      data: { deviceId: `e2e-${accountId}`, operations: [{ operationId: randomUUID(), scopeId: HOGAR, entityId, entityType, action: 'create', baseVersion: null, dependsOn: [], payload, createdAt: new Date().toISOString() }] },
    })

  // Ana planifica la comida; Nora (menor) sugiere dos platos desde su móvil.
  expect((await op(ANA, mealId, 'meal', { date, slot: 'comida', title: lentejas, servings: 4 })).status()).toBe(200)
  for (const title of [`Macarrones ${browserName}`, `Pizza ${browserName}`]) {
    const res = await op(NORA, randomUUID(), 'mealSuggestion', { mealId, proposedBy: NORA, title, recipeId: null, basedOnVersion: 1, status: 'pending', reply: null })
    const body = (await res.json()) as { results: Record<string, { status: string }> }
    expect(Object.values(body.results)[0].status).toBe('applied')
  }

  // Ana sincroniza y ve las dos sugerencias en el menú.
  await page.goto('/#ajustes/datos')
  await page.getByText('Sincronizar ahora').click()
  await page.goto('/#menu')
  const row = page.locator('.row', { hasText: `Comida · ${lentejas}` }).filter({ hasText: '2 sugerencias' })
  await expect(row).toBeVisible()

  // Abre las sugerencias desde el menú contextual (Mayús+F10) y acepta la primera.
  await row.locator('.front').focus()
  await page.keyboard.press('Shift+F10')
  await page.getByRole('menuitem', { name: 'Sugerencias' }).click()
  const sheet = page.getByRole('dialog', { name: 'Sugerencias' })
  await expect(sheet.getByText('Propone Nora')).toHaveCount(2)
  await sheet.locator('.row', { hasText: `Macarrones ${browserName}` }).getByRole('button', { name: 'Aceptar' }).click()
  await expect(page.locator('main').getByText(`Comida · Macarrones ${browserName}`)).toBeVisible()

  // La otra sugerencia se hizo sobre la versión anterior: aceptar pide revisión.
  const moved = page.locator('.row', { hasText: `Comida · Macarrones ${browserName}` })
  await moved.locator('.front').focus()
  await page.keyboard.press('Shift+F10')
  await page.getByRole('menuitem', { name: 'Sugerencias' }).click()
  await sheet.locator('.row', { hasText: `Pizza ${browserName}` }).getByRole('button', { name: 'Aceptar' }).click()
  await expect(sheet.getByRole('alert')).toHaveText('La comida cambió desde que se sugirió. Revísala antes de aceptar.')
  await expect(page.locator('main').getByText(`Comida · Pizza ${browserName}`)).toHaveCount(0)
})
