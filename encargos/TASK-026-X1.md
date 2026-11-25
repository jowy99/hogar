# TASK-026 (X1) · Chat en el centro e iconos elegidos
FILES: prototype/public/favicon.svg prototype/public/icons/apple-touch-icon.png prototype/public/icons/icon-180.png prototype/public/icons/icon-192.png prototype/public/icons/icon-512-maskable.png prototype/public/icons/icon-512.png prototype/public/icons/icon.svg prototype/src/App.tsx prototype/src/core/interpret.ts prototype/src/screens/AjustesScreen.css prototype/src/screens/AjustesScreen.tsx prototype/src/screens/Ask.css prototype/src/screens/Ask.tsx prototype/src/screens/Chat.css prototype/src/screens/Chat.tsx prototype/src/screens/ChatProposals.tsx prototype/src/screens/HoyScreen.css prototype/src/screens/useChatViewport.ts prototype/src/ui/Icon/Icon.tsx prototype/src/ui/Icon/LICENCIAS.md prototype/src/ui/Icon/NavIcon.tsx prototype/src/ui/Sidebar/Sidebar.tsx prototype/src/ui/TabBar/TabBar.css prototype/src/ui/TabBar/TabBar.tsx prototype/src/ui/index.ts prototype/src/core/interpret.test.ts prototype/e2e/pedir.spec.ts prototype/e2e/barra.spec.ts
E2E: chat|barra|menú y recetas|responsive|teclado|offline|aspecto|acceso|ajustes|escritorio|[Cc]ompra|#hoy
COMMIT: feat(chat): chat en el centro de la barra, iconos elegidos e icono de la app
PATCH: X1
PRE:

El parche previo ya está aplicado y revisado por el director: no lo rehagas ni cambies su diseño. No leas `REGLAS-UI.md`, sin imágenes, git ni documentos. Haz solo las pruebas:
1. `interpret.test.ts`: dentro de `describe('interpret', …)`, al final:
```ts
  it('preguntas y saludos no se apuntan', () => {
    for (const t of ['¿Qué tiempo hace?', 'qué cenamos el viernes', 'Hola', 'gracias!', 'cuánto falta para Navidad']) expect(interpret(t, ctx)).toEqual([])
    expect(interpret('que Leo saque la basura', ctx)).toHaveLength(1)
    expect(interpret('Falta queso', ctx)).toHaveLength(1)
  })
```
2. `barra.spec.ts`: en la lista de nombres, `'Añadir'` pasa a `'Chat'`.
3. `e2e/pedir.spec.ts`: deja igual la última prueba («menú y recetas…») y sustituye lo demás (salvo el import) por:
```ts
const chat = async (page: Page) => {
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('button', { name: 'Chat', exact: true }).click()
  return page.getByRole('dialog', { name: 'Chat', exact: true })
}

test('chat: lo escrito se reparte en propuestas y nada se guarda sin confirmar (AC-24)', async ({ page }) => {
  await page.goto('/#hoy')
  const box = await chat(page)
  await box.getByLabel('Pide o apunta algo').fill('Falta leche de avena y que Leo saque la basura mañana')
  await box.getByRole('button', { name: 'Enviar' }).click()
  await expect(box.getByText('Leche de avena', { exact: true })).toBeVisible()
  await expect(box.getByText('Sacar la basura', { exact: true })).toBeVisible()
  await box.getByRole('button', { name: 'Descartar' }).click()
  await expect(box.getByText('De acuerdo, no añado nada.')).toBeVisible()
  await box.getByRole('button', { name: 'Cerrar el chat' }).click()
  await page.goto('/#compra')
  await expect(page.locator('main .row').getByText('Leche de avena')).toHaveCount(0)

  await chat(page)
  await box.getByLabel('Pide o apunta algo').fill('Falta leche de avena y pan rallado')
  await box.getByLabel('Pide o apunta algo').press('Enter')
  await box.getByRole('button', { name: 'Quitar Pan rallado' }).click()
  await box.getByRole('button', { name: 'Añadir', exact: true }).click()
  await expect(box.getByText('Hecho. Esto es lo que he añadido:')).toBeVisible()
  await box.getByRole('button', { name: 'Cerrar el chat' }).click()
  await expect(page.locator('main .row').getByText('Leche de avena')).toBeVisible()
  await expect(page.locator('main .row').getByText('Pan rallado')).toHaveCount(0)
})

test('chat: una pregunta se contesta con lo que sabe hacer y Escape lo cierra', async ({ page }) => {
  await page.goto('/#hoy')
  const box = await chat(page)
  await box.getByRole('button', { name: 'Apuntar lo que falta' }).click()
  await expect(box.getByLabel('Pide o apunta algo')).toHaveValue('Falta ')
  await box.getByLabel('Pide o apunta algo').fill('¿Qué tiempo hace?')
  await box.getByLabel('Pide o apunta algo').press('Enter')
  await expect(box.getByText('Eso todavía no sé hacerlo.')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(box).toBeHidden()
  await expect(page.getByRole('navigation', { name: 'Secciones' })).toBeVisible()
})
```
4. Si otra prueba falla, NO la cambies: dilo en tu respuesta.
Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 3 líneas y la última debe ser exactamente:
ESTADO: HECHO
