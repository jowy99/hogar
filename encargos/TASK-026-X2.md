# TASK-026 (X2) · Chat como sección y página en pantallas grandes
FILES: prototype/src/App.tsx prototype/src/core/interpret.ts prototype/src/screens/AuthScreen.css prototype/src/screens/Chat.css prototype/src/screens/Chat.tsx prototype/src/screens/useChatViewport.ts prototype/src/themes/estilos.css prototype/src/ui/Icon/NavIcon.tsx prototype/src/ui/Scene/Scene.css prototype/src/ui/Scene/Scene.tsx prototype/src/core/interpret.test.ts prototype/e2e/pedir.spec.ts prototype/e2e/responsive.spec.ts prototype/e2e/chat-grande.spec.ts
E2E: chat|barra|menú y recetas|responsive|teclado|offline|aspecto|acceso|escritorio|#hoy
COMMIT: feat(chat): sección propia, página en pantallas grandes y solo cosas de la casa
PATCH: X2
PRE:

El parche previo ya está aplicado y revisado por el director: no lo rehagas ni cambies su diseño. No leas `REGLAS-UI.md`, sin imágenes, git ni documentos. Haz solo las pruebas:
1. `interpret.test.ts`: en la prueba «preguntas y saludos no se apuntan», añade a la lista `'escribe un poema'`, `'dime las noticias'` y `'cuéntame un chiste'`.
2. `responsive.spec.ts`, línea 24: añade `'#chat'` a la lista, después de `'#tareas'`.
3. `pedir.spec.ts`: en la función `chat`, `getByRole('dialog', { name: 'Chat', exact: true })` pasa a `getByRole('region', { name: 'Chat', exact: true })`; `'Eso todavía no sé hacerlo.'` pasa a `'Solo puedo ayudarte con tu casa'`; `await expect(box).toBeHidden()` se queda. En la primera prueba, tras el segundo `Cerrar el chat`, la página ya está en `#compra`.
4. `e2e/chat-grande.spec.ts`, exacto:
```ts
import { test, expect } from '@playwright/test'

test('chat en pantalla grande: sección de la barra lateral, atajo y conversación que se conserva', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/#compra')
  await page.keyboard.press('Control+k')
  const box = page.getByRole('region', { name: 'Chat', exact: true })
  await expect(box.getByLabel('Pide o apunta algo')).toBeFocused()
  await expect(page.getByRole('navigation', { name: 'Secciones' }).getByRole('button', { name: 'Chat' })).toHaveAttribute('aria-current', 'page')
  await box.getByLabel('Pide o apunta algo').fill('Falta leche de avena')
  await box.getByLabel('Pide o apunta algo').press('Enter')
  await expect(box.getByText('Leche de avena', { exact: true })).toBeVisible()
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('button', { name: 'Menú' }).click()
  await expect(box).toHaveCount(0)
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('button', { name: 'Chat' }).click()
  await expect(box.getByText('Leche de avena', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0)
})
```
5. Si otra prueba falla, NO la cambies: dilo en tu respuesta.
Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 3 líneas y la última debe ser exactamente:
ESTADO: HECHO
