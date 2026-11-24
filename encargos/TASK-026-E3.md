# TASK-026 (E3) · Receta en pantallas anchas
FILES: prototype/src/screens/RecetasScreen.tsx prototype/src/screens/RecetasScreen.css prototype/e2e/receta-ancha.spec.ts
E2E: receta ancha|detalle-receta|catálogo y detalle|modo cocina|crear y editar|editar una receta
COMMIT: fix(recetas): cocinar también en tableta y escritorio
PATCH:
PRE:

Fallo: desde 768 px «Cocinar» está oculto y no hay otro. Cópialo tal cual; el móvil no cambia. No leas `REGLAS-UI.md`, sin git ni documentos.
1. `RecetasScreen.tsx`: justo antes del `</div>` que cierra `rdetail-side` (después del `</div>` de `rmeta`): `{hasSteps && <button type="button" tabIndex={0} className="rcook" onClick={() => setCooking(true)}>Cocinar</button>}`. Deja `BottomActions` donde está (es el del móvil).
2. `RecetasScreen.css`: dentro de `@media(min-width:768px)`, sustituye las reglas de `.rdetail`, `.rdetail-side`, `.rdetail-main`, `.rhero` y `.rcook` por:
```css
  .rdetail{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:clamp(24px,3vw,40px);align-items:start;padding-right:var(--gutter)}
  .rdetail-side{position:sticky;top:var(--sp-4);padding:0}
  .rdetail-main{padding:0}
  .rhero{width:auto;margin-inline:0;max-width:100%;height:clamp(220px,34vh,320px);border-radius:24px}
  .rdetail .rmeta{margin-top:var(--sp-4)}
  .rdetail .large h2{font-size:28px;text-wrap:balance}
  .rcook{display:grid;place-items:center;width:100%;min-height:52px;margin-top:var(--sp-4);border:0;border-radius:999px;background:var(--accent);color:var(--accent-fg);font:650 17px var(--text);cursor:pointer}
  .rcook:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
```
3. `e2e/receta-ancha.spec.ts`, exacto:
```ts
import { test, expect } from '@playwright/test'

for (const width of [768, 1280]) {
  test(`receta ancha: se puede cocinar a ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/#recetas')
    await page.locator('main').getByText('Gazpacho andaluz').first().click()
    const cook = page.getByRole('button', { name: 'Cocinar' })
    await expect(cook).toHaveCount(1)
    await cook.click()
    await expect(page.locator('.cook')).toBeVisible()
  })
}
```
Comprueba con `npm --prefix prototype run capturas -- receta portatil lavanda claro` y `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 3 líneas y la última debe ser exactamente:
ESTADO: HECHO
