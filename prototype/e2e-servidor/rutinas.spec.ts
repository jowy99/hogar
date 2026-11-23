import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'

const API = 'http://localhost:8788'
const HOGAR = '1a1a1a1a-0000-0000-0000-000000000001'
const ANA = 'a1a1a1a1-0000-0000-0000-000000000001'
const LEO = 'e1e1e1e1-0000-0000-0000-000000000003'

// AC-10: dos miembros aceptan un relevo puntual, no queda deuda y el resto del plan se conserva.
test('relevo sin deuda: Leo cede su martes, Ana lo acepta en la app y la rotación sigue igual (AC-10)', async ({ page, request, browserName }) => {
  const routineId = randomUUID()
  const title = `Fregar ${browserName}`
  const push = async (account: string, o: object) => {
    const operationId = randomUUID()
    const res = await request.post(`${API}/sync/push`, {
      headers: { 'x-test-account': account },
      data: { deviceId: `e2e-${account}`, operations: [{ operationId, scopeId: HOGAR, dependsOn: [], createdAt: new Date().toISOString(), ...o }] },
    })
    return ((await res.json()) as { results: Record<string, { status: string; code?: string }> }).results[operationId]
  }

  // Rutina rotatoria Ana/Leo de lunes a viernes: lunes 9 Ana, martes 10 Leo, miércoles 11 Ana.
  expect((await push(ANA, { entityId: routineId, entityType: 'routine', action: 'create', baseVersion: null, payload: {
    title, durationMin: 20, startDate: '2026-11-09', recurrence: { every: 'week', interval: 1, weekdays: [0, 1, 2, 3, 4] },
    assignment: { mode: 'rotating', people: [ANA, LEO] }, window: null, active: true,
  } })).status).toBe('applied')
  // Leo, desde su móvil, cede su martes a Ana sin pedir nada a cambio.
  expect((await push(LEO, { entityId: randomUUID(), entityType: 'swap', action: 'create', baseVersion: null, payload: {
    occurrence: { routineId, date: '2026-11-10' }, from: LEO, to: ANA, acceptedByFrom: true, acceptedByTo: false,
    compensation: null, status: 'proposed', basedOnVersion: 1,
  } })).status).toBe('applied')

  await page.goto('/#ajustes/datos')
  await page.getByText('Sincronizar ahora').click()
  await page.goto('/#tareas')
  await page.getByRole('button', { name: 'Rutinas' }).click()
  const req = page.locator('.row', { hasText: `${title} · Martes 10` }).filter({ hasText: 'Leo te lo cede' })
  await expect(req).toBeVisible()
  await req.getByRole('button', { name: 'Aceptar' }).click()

  const day = (label: RegExp) => page.locator('section', { has: page.getByRole('heading', { name: label }) }).locator('.row', { hasText: title })
  await expect(day(/Martes 10/)).toContainText('Ana · cubre a Leo')
  await expect(day(/Miércoles 11/)).toContainText('Ana')
  await expect(day(/Jueves 12/)).toContainText('Leo')

  // El servidor lo tiene confirmado (dos aceptaciones, cada una con su cuenta).
  await page.goto('/#ajustes/datos')
  await page.getByText('Sincronizar ahora').click()
  await expect(page.locator('.front', { hasText: 'Cambios sin enviar' })).toContainText('Ninguno')
  const serverStatus = async () => {
    const pull = await request.get(`${API}/sync/pull?householdId=${HOGAR}&deviceId=e2e-leo-${browserName}`, { headers: { 'x-test-account': LEO } })
    return ((await pull.json()) as { changes: { entityType: string; data: { occurrence?: { routineId: string }; status?: string } }[] }).changes
      .filter((c) => c.entityType === 'swap' && c.data.occurrence?.routineId === routineId)
      .map((c) => c.data.status)
  }
  await expect.poll(serverStatus, { timeout: 10_000 }).toEqual(['confirmed'])
})
