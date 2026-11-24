# TASK-026 (C1) · Compra: añadir varios artículos seguidos
FILES: prototype/src/screens/CompraScreen.tsx prototype/src/screens/CompraScreen.css prototype/e2e/compra.spec.ts
E2E: [Cc]ompra|#compra|súper
COMMIT: feat(compra): la hoja sigue abierta para añadir varios artículos
PATCH:
PRE:

Decisión del usuario: tras «Añadir», la hoja «Nuevo artículo» sigue abierta. Aplícalo tal cual en `NewItemSheet` (final de `CompraScreen.tsx`). No leas `REGLAS-UI.md`, no abras imágenes, sin git ni documentos. Criterios: WCAG 4.1.3 (mensaje de estado), `frontend-director` (feedback y continuidad).
1. Cantidad inicial `'1'` en vez de `''` (en `useState` y en `close`).
2. Estado nuevo `const [added, setAdded] = useState<string[]>([])`. `close` también lo vacía.
3. En `add`, tras `addShoppingItem`, en lugar de `close()`: `setAdded((a) => [...a, name.trim()]); setName(''); setQty('1'); setUnit('ud'); setError(null); document.getElementById('ni-name')?.focus()`.
4. El campo de nombre: `enterKeyHint="done"` y el mismo `onKeyDown` de Intro que tiene el de cantidad.
5. Bajo el bloque `.group`: `<p className="hint ni-added" role="status">{added.length > 0 && `${added.length === 1 ? '1 añadido' : `${added.length} añadidos`}: ${added.slice(-3).join(', ')}`}</p>`. En `CompraScreen.css`: `.ni-added{min-height:1.4em;margin:var(--sp-3) 0 0;color:var(--ok);overflow-wrap:anywhere}`. Busca antes con grep que `.ni-added` no exista.
6. El botón de cerrar de la hoja ya existe («Cancelar»): no lo cambies. No toques `ui/Sheet`.
7. `e2e/compra.spec.ts`, prueba nueva al final, exacta:
```ts
test('compra: añadir varios artículos sin cerrar la hoja', async ({ page }) => {
  await page.goto('/#compra')
  await page.getByRole('button', { name: 'Añadir artículo' }).first().click()
  const sheet = page.getByRole('dialog', { name: 'Nuevo artículo' })
  await sheet.locator('#ni-name').fill('Café')
  await sheet.locator('#ni-name').press('Enter')
  await expect(sheet.getByRole('status')).toContainText('1 añadido: Café')
  await expect(sheet.locator('#ni-name')).toBeFocused()
  await sheet.locator('#ni-name').fill('Harina')
  await sheet.getByRole('button', { name: 'Añadir', exact: true }).click()
  await expect(sheet.getByRole('status')).toContainText('2 añadidos: Café, Harina')
  await sheet.getByRole('button', { name: 'Añadir', exact: true }).click()
  await expect(sheet.getByRole('alert')).toContainText('Escribe qué hay que comprar')
  await sheet.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.locator('main .row').getByText('Café')).toBeVisible()
  await expect(page.locator('main .row').getByText('Harina')).toBeVisible()
})
```
Comprueba con `npm --prefix prototype run check`. Si una prueba falla, corrige el código, nunca la aserción.
Tu respuesta final es un mensaje de 3 líneas (no lo escribas en ningún archivo) y la última debe ser exactamente:
ESTADO: HECHO
