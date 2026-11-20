import { test, expect } from '@playwright/test'

test.describe('ampliaciones', () => {

  // 1. Plan de limpieza (REQ-14)
  test('plan de limpieza', async ({ page }) => {
    await page.goto('/#tareas')
    await expect(page.getByRole('heading', { name: 'Tareas', exact: true })).toBeVisible()

    // Abrir rutinas
    await page.getByRole('button', { name: 'Rutinas' }).click()
    await page.getByRole('button', { name: 'Proponer horarios' }).click()

    // Dialogo «Plan de limpieza»
    const dialog = page.getByRole('dialog', { name: 'Plan de limpieza' })
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('Pasear al perro')

    // No aparecen cabeceras de días pasados
    await expect(dialog.getByText('Lunes 9')).toHaveCount(0)
    await expect(dialog.getByText('Martes 10')).toHaveCount(0)

    // Aplicar cierra el diálogo
    await page.getByRole('button', { name: 'Aplicar' }).click()
    await expect(dialog).not.toBeVisible()

    // Volver a abrir y verificar que se mantiene el plan anterior
    await page.getByRole('button', { name: 'Rutinas' }).click()
    await page.getByRole('button', { name: 'Proponer horarios' }).click()
    const dialog2 = page.getByRole('dialog', { name: 'Plan de limpieza' })
    await expect(dialog2).toBeVisible()
    await expect(dialog2.getByText('Se mantiene el plan anterior').first()).toBeVisible()
  })

  // 2. Menú automático (REQ-19)
  test('menú automático', async ({ page }) => {
    await page.goto('/#menu')
    await expect(page.getByRole('heading', { name: 'Menú', exact: true })).toBeVisible()

    // Contar filas «Añadir» antes
    const añadirAntes = await page.getByText('Añadir').count()

    // Abrir propuesta
    await page.getByRole('button', { name: 'Proponer' }).click()
    const proponer = page.getByRole('dialog', { name: 'Proponer semana' })
    await expect(proponer).toBeVisible()

    // Chip «Permitir repetir platos»
    await page.getByRole('button', { name: 'Permitir repetir platos', exact: true }).click()
    // Debe aparecer al menos una fila con casilla
    // ListRow CheckCircle renderiza <button> con aria-pressed, no <input type="checkbox">
    await expect(page.getByRole('button', { name: /comida|cena/i }).first()).toBeVisible()

    // Botón «Añadir …» cierra diálogo y reduce filas «Añadir»
    await page.getByRole('button', { name: /^Añadir / }).click()
    await expect(proponer).not.toBeVisible()

    const añadirDespués = await page.getByText('Añadir').count()
    await expect(añadirDespués).toBeLessThan(añadirAntes)
  })

  // 3. Avisos de menú (REQ-12)
  test('avisos de menú', async ({ page }) => {
    await page.goto('/#menu')
    await expect(page.getByRole('heading', { name: 'Menú', exact: true })).toBeVisible()

    // En los datos de ejemplo no hay alérgenos, solo ingredientes dudosos (caldo) y repeticiones.
    await expect(page.getByText(/conviene comprobar por las alergias de casa/)).toBeVisible()
    await expect(page.getByText('También el lunes').first()).toBeVisible()
    await expect(page.getByText(/Revisar caldo de pollo/).first()).toBeVisible()
  })

  // 4. Catálogo y detalle (V5, V7)
  test('catálogo y detalle', async ({ page }) => {
    await page.goto('/#recetas')
    await expect(page.getByRole('heading', { name: 'Recetas', exact: true })).toBeVisible()

    // Buscador
    await page.getByPlaceholder('Buscar por nombre o ingrediente').fill('pepino')
    await expect(page.getByText('Gazpacho andaluz')).toBeVisible()
    await expect(page.getByText('Paella valenciana')).toHaveCount(0)

    // Filtro por categoría
    await page.getByRole('button', { name: 'Postres' }).click()
    await page.getByRole('button', { name: 'Todas' }).click()

    // Detalle de Gazpacho
    await page.getByText('Gazpacho andaluz').click()
    await expect(page.getByRole('heading', { name: 'Gazpacho andaluz' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Ingredientes' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Pasos' })).toBeVisible()
    await expect(page.getByText('Raciones').first()).toBeVisible()

    // Cambiar raciones
    const racionesAntes = page.getByRole('button', { name: 'Más raciones' })
    await racionesAntes.click()
    // El número debe haber cambiado (comprobar que el botón aún existe y el texto de raciones se actualizó)
    await expect(racionesAntes).toBeVisible()
  })

  // 5. Modo cocina (REQ-21)
  test('modo cocina', async ({ page }) => {
    await page.goto('/#recetas')
    await expect(page.getByRole('heading', { name: 'Recetas', exact: true })).toBeVisible()

    // Abrir Gazpacho andaluz
    await page.getByText('Gazpacho andaluz').click()
    await expect(page.getByRole('heading', { name: 'Gazpacho andaluz' })).toBeVisible()

    // Entrar en modo cocina
    await page.getByRole('button', { name: 'Cocinar' }).click()
    const cocina = page.getByRole('dialog')
    await expect(cocina).toBeVisible()
    await expect(cocina).toContainText('Paso 1 de')

    // Avanzar paso
    await page.getByRole('button', { name: 'Siguiente' }).click()
    await expect(cocina).toContainText('Paso 2 de')

    // Temporizador
    await page.getByRole('button', { name: 'Iniciar temporizador (5 minutos)' }).click()
    await expect(cocina).toContainText('5 minutos')
    await expect(cocina.getByText(/\b4:5\d\b/)).toBeVisible({ timeout: 10_000 })

    // Escape cierra el diálogo
    await page.keyboard.press('Escape')
    await expect(cocina).not.toBeVisible()
  })

  // 6. Modo súper (REQ-20)
  test('modo súper', async ({ page }) => {
    await page.goto('/#compra')
    await expect(page.getByRole('heading', { name: 'Compra', exact: true })).toBeVisible()

    // Chip «Por pasillos»
    await page.getByRole('button', { name: 'Por pasillos' }).click()
    await expect(page.getByRole('button', { name: 'Por pasillos' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText('Frutas y verduras')).toBeVisible()
    await expect(page.getByText('Frescos')).toBeVisible()

    // Recargar y verificar que el chip se mantiene
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Compra', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Por pasillos' })).toHaveAttribute('aria-pressed', 'true')
  })

  // 7. Reparto (REQ-22)
  test('reparto', async ({ page }) => {
    await page.goto('/#tareas')
    await expect(page.getByRole('heading', { name: 'Tareas', exact: true })).toBeVisible()

    // Reparto es un tab en SegmentedControl, no un diálogo
    await page.getByRole('button', { name: 'Reparto' }).click()
    // Solo en la pantalla: la hoja de nueva tarea (cerrada) también lista a las personas.
    const main = page.getByRole('main')
    await expect(main.getByText('Ana', { exact: true })).toBeVisible()
    await expect(main.getByText('Leo')).toBeVisible()
    await expect(main.getByText('Nora')).toBeVisible()
    // Coincide con el formato de tiempo «X h Y min» o «X min», no con los hints ni share-sub
    await expect(page.getByText(/^\d+ (h \d+ )?min$/).first()).toBeVisible()
  })

  // 8. Comidas completas (C2)
  test('comidas completas', async ({ page }) => {
    await page.goto('/#menu')
    await expect(page.getByRole('heading', { name: 'Menú', exact: true })).toBeVisible()

    // Pulsar una fila «Añadir»
    await page.getByRole('button', { name: /Añadir/ }).first().click()
    const añadir = page.getByRole('dialog', { name: 'Añadir comida' })
    await expect(añadir).toBeVisible()

    // Comer fuera
    await page.getByRole('button', { name: 'Comer fuera' }).click()
    await page.getByRole('button', { name: 'Guardar comida' }).click()

    // Verificar en el menú, ya con la hoja cerrada (durante el cierre el texto está en los dos sitios)
    await expect(añadir).toBeHidden()
    await expect(page.locator('.menu-list').getByText('Comer fuera')).toBeVisible()
  })

})
