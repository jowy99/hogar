import { test, expect, type Page } from '@playwright/test'

// Sin sesión guardada: la app empieza en la pantalla de acceso (proveedor simulado, DEC-06).
test.use({ storageState: { cookies: [], origins: [] } })

const entrar = (page: Page) => page.getByRole('button', { name: 'Entrar', exact: true })
const hoy = (page: Page) => page.getByRole('heading', { name: 'Hoy', exact: true })
const acceso = (page: Page) => page.getByRole('heading', { name: 'Entra en tu hogar' })

async function entrarComoAna(page: Page) {
  await page.goto('/')
  await page.getByLabel('Correo').fill('prueba@ejemplo.es')
  await page.getByLabel('Contraseña').fill('probando la casa 2026')
  await entrar(page).click()
  await expect(hoy(page)).toBeVisible()
}

test('sin sesión se ve la pantalla de acceso', async ({ page }) => {
  await page.goto('/')
  await expect(acceso(page)).toBeVisible()
})

test('entra con correo y contraseña', async ({ page }) => {
  await entrarComoAna(page)
})

test('una contraseña incorrecta no deja entrar y no revela si la cuenta existe', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Correo').fill('prueba@ejemplo.es')
  await page.getByLabel('Contraseña').fill('contraseña mala de verdad')
  await entrar(page).click()
  await expect(page.getByText('Correo o contraseña incorrectos.')).toBeVisible()
  await expect(acceso(page)).toBeVisible()
})

test('entra con un código por correo', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Entrar con un código por correo' }).click()
  await page.getByLabel('Correo').fill('prueba@ejemplo.es')
  await page.getByRole('button', { name: 'Enviar el código' }).click()
  const aviso = page.getByText(/Modo de prueba: el código es/)
  await expect(aviso).toBeVisible()
  const code = (await aviso.textContent())?.match(/\d{6}/)?.[0] ?? ''
  expect(code).toMatch(/^\d{6}$/)
  await page.getByLabel('Código').fill(code)
  await entrar(page).click()
  await expect(hoy(page)).toBeVisible()
})

test('cerrar sesión vuelve a la pantalla de acceso', async ({ page }) => {
  await entrarComoAna(page)
  await page.getByRole('button', { name: /Abrir ajustes/ }).first().click()
  await page.getByRole('button', { name: /^Cuenta/ }).click()
  await page.getByRole('button', { name: 'Cerrar sesión' }).click()
  await expect(acceso(page)).toBeVisible()
})

test('crear cuenta: pide confirmar el correo con un código y después entra', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Crea tu cuenta' }).click()
  await page.getByLabel('Nombre').fill('Marta')
  await page.getByLabel('Correo').fill('marta@ejemplo.es')
  await page.getByLabel('Contraseña', { exact: true }).fill('mi casa tiene un patio')
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Confirma tu correo' })).toBeVisible()
  const aviso = page.getByText(/Modo de prueba: el código es/)
  const code = (await aviso.textContent())?.match(/\d{6}/)?.[0] ?? ''
  await page.getByLabel('Código').fill(code)
  await page.getByRole('button', { name: 'Crear la cuenta' }).click()
  await expect(hoy(page)).toBeVisible()
})
