# TASK-026 (B2) · Barra sin letras
FILES: prototype/src/App.tsx prototype/src/ui/Icon/Icon.tsx prototype/src/ui/TabBar/TabBar.css prototype/src/ui/TabBar/TabBar.tsx prototype/e2e/barra.spec.ts
E2E: barra|pedir|menú y recetas|responsive|teclado|offline|aspecto|acceso
COMMIT: feat(barra): iconos propios sin letras, misma forma para la selección y añadir
PATCH: B2
PRE:

El parche previo ya está aplicado y revisado por el director: no lo rehagas. No leas `REGLAS-UI.md`, sin imágenes, git ni documentos. Crea solo `prototype/e2e/barra.spec.ts`, exacto:
```ts
import { test, expect } from '@playwright/test'

test('barra: sin letras a la vista, con nombre para lectores de pantalla y objetivos grandes', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/#hoy')
  const bar = page.getByRole('navigation', { name: 'Secciones' })
  for (const name of ['Hoy', 'Tareas', 'Añadir', 'Menú', 'Compra']) {
    const button = bar.getByRole('button', { name, exact: true })
    const box = (await button.boundingBox())!
    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect((await button.locator('span').boundingBox())!.width).toBeLessThanOrEqual(1)
  }
  await bar.getByRole('button', { name: 'Compra', exact: true }).click()
  await expect(bar.getByRole('button', { name: 'Compra', exact: true })).toHaveAttribute('aria-current', 'page')
})
```
Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 2 líneas y la última debe ser exactamente:
ESTADO: HECHO
