import { test, expect } from '@playwright/test'

/** Olvido de contraseña con el enlace del correo, contra el servidor real (CON-06). */
const API = 'http://localhost:8788'
const APP_REAL = 'http://localhost:4176'

test('el enlace del correo deja elegir una contraseña nueva, entra y anula la antigua', async ({ page, request }) => {
  const email = `reset-${Date.now()}@ejemplo.es`
  const vieja = 'una frase larga y segura'
  const nueva = 'otra frase distinta y larga'
  const h = { origin: APP_REAL }

  expect((await request.post(`${API}/auth/register`, { headers: h, data: { name: 'Lucía', email, password: vieja } })).status()).toBe(202)
  const alta = await (await request.get(`${API}/test/last-mail?to=${encodeURIComponent(email)}`)).json() as { text: string }
  expect((await request.post(`${API}/auth/code/verify`, { headers: h, data: { email, code: alta.text.match(/\d{6}/)?.[0], purpose: 'verify' } })).status()).toBe(200)

  expect((await request.post(`${API}/auth/password/forgot`, { headers: h, data: { email } })).status()).toBe(202)
  const correo = await (await request.get(`${API}/test/last-mail?to=${encodeURIComponent(email)}`)).json() as { text: string }
  const link = correo.text.match(/https?:\/\/\S+#restablecer=\S+/)?.[0] ?? ''
  expect(link.startsWith(`${APP_REAL}/#restablecer=`)).toBe(true)

  await page.goto(link)
  await expect(page.getByRole('heading', { name: 'Elige una contraseña nueva' })).toBeVisible()
  await page.getByLabel('Contraseña nueva').fill(nueva)
  await page.getByRole('button', { name: 'Guardar y entrar' }).click()
  await expect(page.getByRole('heading', { name: 'Completa tu cuenta' })).toBeVisible()
  expect(await page.evaluate(() => location.hash)).toBe('')

  expect((await request.post(`${API}/auth/login`, { headers: h, data: { email, password: vieja } })).status()).toBe(401)
  expect((await request.post(`${API}/auth/login`, { headers: h, data: { email, password: nueva } })).status()).toBe(200)
})
