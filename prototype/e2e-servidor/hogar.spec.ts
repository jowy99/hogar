import { test, expect, type Page } from '@playwright/test'

/** Alta real, hogar nuevo e invitación aceptada por otra persona (CON-06, CON-07), contra el servidor de verdad. */
const API = 'http://localhost:8788'
const APP_REAL = 'http://localhost:4176'
const PASSWORD = 'una frase larga y segura'

const unique = (name: string) => `${name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@ejemplo.es`

async function signUp(page: Page, name: string, email: string) {
  await expect(page.getByRole('heading', { name: 'Entra en tu hogar' })).toBeVisible()
  await page.getByRole('button', { name: 'Crea tu cuenta' }).click()
  await page.getByLabel('Nombre').fill(name)
  await page.getByLabel('Correo').fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Confirma tu correo' })).toBeVisible()
  const mail = await (await page.request.get(`${API}/test/last-mail?to=${encodeURIComponent(email)}`)).json() as { text: string }
  await page.getByLabel('Código').fill(mail.text.match(/\d{6}/)?.[0] ?? '')
  await page.getByRole('button', { name: 'Crear la cuenta' }).click()
}

test('una cuenta nueva crea su hogar e invita a otra persona, que se une desde el enlace', async ({ browser }) => {
  const nombreHogar = `Casa de prueba ${Date.now() % 100000}`

  // Marta: alta, hogar nuevo.
  const martaCtx = await browser.newContext()
  const marta = await martaCtx.newPage()
  await marta.goto(APP_REAL)
  await signUp(marta, 'Marta', unique('marta'))
  await expect(marta.getByRole('heading', { name: 'Tu hogar' })).toBeVisible()
  await marta.getByRole('button', { name: 'Crear un hogar' }).click()
  await marta.getByLabel('Nombre del hogar').fill(nombreHogar)
  await marta.getByRole('button', { name: 'Crear el hogar' }).click()
  await expect(marta.getByRole('heading', { name: 'Hoy', exact: true })).toBeVisible()
  await expect(marta.getByRole('button', { name: new RegExp(nombreHogar) }).first()).toBeVisible()

  // Invitación desde Ajustes.
  const hogar = JSON.parse(await marta.evaluate(() => localStorage.getItem('hogar') ?? '{}')) as { id: string }
  await marta.getByRole('button', { name: /Abrir ajustes/ }).first().click()
  await expect(marta.getByText('Marta (tú)')).toBeVisible()
  await marta.getByRole('button', { name: 'Invitar a alguien' }).click()
  const url = (await marta.locator('[role="status"] code').textContent()) ?? ''
  expect(url).toContain(`${APP_REAL}/#invitacion=`)
  await expect(marta.getByText('Invitación como adulto')).toBeVisible()

  // Pablo: abre el enlace, se da de alta y se une.
  const pabloCtx = await browser.newContext()
  const pablo = await pabloCtx.newPage()
  await pablo.goto(url)
  await signUp(pablo, 'Pablo', unique('pablo'))
  await expect(pablo.getByRole('heading', { name: `Unirte a ${nombreHogar}` })).toBeVisible()
  await expect(pablo.getByText('Marta te invita como persona adulta.')).toBeVisible()
  await pablo.getByRole('button', { name: `Unirme a ${nombreHogar}` }).click()
  await expect(pablo.getByRole('heading', { name: 'Hoy', exact: true })).toBeVisible()
  await expect(pablo.getByRole('button', { name: new RegExp(nombreHogar) }).first()).toBeVisible()
  expect(await pablo.evaluate(() => location.hash)).not.toContain('invitacion')

  // Marta ve a Pablo en Ajustes; la invitación usada ya no está pendiente.
  await marta.reload()
  await expect(marta.getByRole('button', { name: 'Pablo Adulto' })).toBeVisible()
  await expect(marta.getByText('Invitación como adulto')).toHaveCount(0)

  // Los dos aparecen como miembros.
  const members = await (await pablo.request.get(`${API}/households/${hogar.id}/members`)).json() as { members: { name: string; role: string }[] }
  expect(members.members.map((m) => `${m.name}:${m.role}`).sort()).toEqual(['Marta:admin', 'Pablo:adult'])

  // Pablo cierra sesión: vuelve al acceso y sus datos locales desaparecen.
  await pablo.getByRole('button', { name: /Abrir ajustes/ }).first().click()
  await pablo.getByRole('button', { name: 'Cerrar sesión' }).click()
  await expect(pablo.getByRole('heading', { name: 'Entra en tu hogar' })).toBeVisible()
  const dbs = await pablo.evaluate(async () => (await indexedDB.databases()).map((d) => d.name ?? ''))
  expect(dbs.filter((n) => n.startsWith('organizador-'))).toEqual([])
  await martaCtx.close()
  await pabloCtx.close()
})
