import { test, expect, type APIRequestContext } from '@playwright/test'

const API = 'http://localhost:8788'
const ORIGIN = 'http://localhost:4175'

/** Alta completa: pide el registro y lo confirma con el código del correo (ruta de pruebas local). */
async function signUp(ctx: APIRequestContext, e: string, password: string) {
  const reg = await ctx.post(`${API}/auth/register`, { headers: { origin: ORIGIN }, data: { name: 'Prueba', email: e, password } })
  expect(reg.status()).toBe(202)
  expect((await ctx.get(`${API}/auth/session`)).status()).toBe(401)
  const mail = await (await ctx.get(`${API}/test/last-mail?to=${encodeURIComponent(e)}`)).json() as { text: string }
  const code = mail.text.match(/\d{6}/)?.[0] ?? ''
  const ok = await ctx.post(`${API}/auth/code/verify`, { headers: { origin: ORIGIN }, data: { email: e, code, purpose: 'verify' } })
  expect(ok.status()).toBe(200)
  return ok
}

function email(): string {
  return `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@ejemplo.es`
}

test('registro, sesión y salida', async ({ playwright }) => {
  const ctx = await playwright.request.newContext()
  const e = email()
  const password = 'una frase larga y segura'

  await signUp(ctx, e, password)

  const sesion = await ctx.get(`${API}/auth/session`)
  await expect(sesion.status()).toBe(200)
  const body = await sesion.json() as { account?: { email?: string } }
  await expect(body.account?.email).toBe(e)

  const me = await ctx.get(`${API}/me`)
  await expect(me.status()).toBe(200)

  const logout = await ctx.post(`${API}/auth/logout`)
  await expect(logout.status()).toBe(204)

  const sesion2 = await ctx.get(`${API}/auth/session`)
  await expect(sesion2.status()).toBe(401)

  await ctx.dispose()
})

test('entrada con contraseña', async ({ playwright }) => {
  const ctx = await playwright.request.newContext()
  const e = email()
  const password = 'una frase larga y segura'

  await signUp(ctx, e, password)

  await ctx.post(`${API}/auth/logout`)

  const login = await ctx.post(`${API}/auth/login`, {
    headers: { origin: ORIGIN },
    data: { email: e.toUpperCase(), password },
  })
  await expect(login.status()).toBe(200)

  const loginMal = await ctx.post(`${API}/auth/login`, {
    headers: { origin: ORIGIN },
    data: { email: e.toUpperCase(), password: 'contraseña incorrecta' },
  })
  await expect(loginMal.status()).toBe(401)
  const malBody = await loginMal.json() as { code?: string }
  await expect(malBody.code).toBe('INVALID_CREDENTIALS')

  await ctx.dispose()
})

test('origen desconocido', async ({ playwright }) => {
  const ctx = await playwright.request.newContext()
  const e = email()
  const password = 'una frase larga y segura'

  await signUp(ctx, e, password)

  const logoutMalo = await ctx.post(`${API}/auth/logout`, {
    headers: { origin: 'https://malo.example' },
  })
  await expect(logoutMalo.status()).toBe(403)
  const logoutMalBody = await logoutMalo.json() as { code?: string }
  await expect(logoutMalBody.code).toBe('FORBIDDEN_ORIGIN')

  const sesion = await ctx.get(`${API}/auth/session`)
  await expect(sesion.status()).toBe(200)

  await ctx.dispose()
})

test('CORS con credenciales', async ({ playwright }) => {
  const ctx = await playwright.request.newContext()

  const health = await ctx.get(`${API}/health`, {
    headers: { origin: ORIGIN },
  })
  await expect(health.status()).toBe(200)
  const headers = health.headers()
  await expect(headers['access-control-allow-origin']).toBe('http://localhost:4175')
  await expect(headers['access-control-allow-credentials']).toBe('true')

  await ctx.dispose()
})

test('la pantalla de acceso real no ofrece proveedores que aún no funcionan', async ({ page }) => {
  await page.goto('http://localhost:4176/')
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /Continuar con (Google|Apple)/ })).toHaveCount(0)
  await expect(page.locator('.aor')).toHaveCount(0)
})
