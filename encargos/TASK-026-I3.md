# TASK-026 (I3) · Botón para pedir o apuntar junto a la barra
FILES: prototype/src/App.tsx prototype/src/ui/TabBar/TabBar.css prototype/src/ui/LargeTitleHeader/LargeTitleHeader.tsx prototype/src/ui/LargeTitleHeader/LargeTitleHeader.css prototype/src/screens/HoyScreen.tsx prototype/src/screens/TareasScreen.tsx prototype/src/screens/CompraScreen.tsx prototype/src/screens/RecetasScreen.tsx prototype/src/themes/estilos.css prototype/src/screens/Ask.css prototype/e2e/pedir.spec.ts
E2E: pedir|responsive|teclado|offline|[Cc]ompra|crear y editar|#hoy|#tareas|#recetas|escritorio|editar una
COMMIT: feat(pedir): botón junto a la barra y fila «Añadir» en las listas
PATCH:
PRE:

REQ-24. Diseño cerrado, cópialo. No leas `REGLAS-UI.md`, sin imágenes, git ni documentos. Si una prueba existente falla, corrige el código, nunca la aserción.
1. `App.tsx`, en `Home`: `const [asking, setAsking] = useState(false)`; importa `Ask` y `AskMark` de `./screens/Ask`. Justo después de `<TabBar … />`: `{tab !== 'ajustes' && !s.accessRevoked && !s.copyExpired && <button type="button" tabIndex={0} className="askbtn" aria-label="Pedir o apuntar" onClick={() => setAsking(true)}><AskMark /></button>}` y `<Ask open={asking} onClose={() => setAsking(false)} />`. Efecto: con `(e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'`, si no hay `.sheet.open` ni `.cook` en el documento, `e.preventDefault()` y `setAsking(true)`; limpia el listener.
2. `Ask.css`, al final:
```css
/* Botón junto a la barra (móvil). En escritorio lo sustituye el campo de arriba. */
.askbtn{position:fixed;z-index:5;right:max(16px,env(safe-area-inset-right,0px));bottom:calc(var(--tab-gap) + 4px);display:grid;place-items:center;width:56px;height:56px;padding:0;border:0;border-radius:50%;background:var(--accent);color:var(--accent-fg);box-shadow:var(--gl-sh);transition:scale .2s,bottom .3s}
.askbtn svg{width:27px;height:27px}
.askbtn:active{scale:.95}
.askbtn:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
:root.sheet-open .askbtn{visibility:hidden}
:root.tab-min .askbtn{bottom:calc(var(--tab-gap) - 1px)}
@media (max-width:359px){.askbtn{right:10px;width:50px;height:50px;bottom:calc(var(--tab-gap) + 7px)}}
@media (max-height:480px) and (max-width:899px){.askbtn,:root.tab-min .askbtn{width:48px;height:48px;bottom:var(--tab-gap)}}
@media (prefers-reduced-motion:reduce){.askbtn{transition:none}}
@media (min-width:900px){.askbtn{display:none}}
/* Fila «Añadir» al principio de una lista. */
.ask-add{display:flex;align-items:center;gap:var(--sp-3);width:100%;min-height:56px;padding:0 var(--sp-4);border:0;border-bottom:1px solid var(--sep);background:var(--surface);color:var(--accent);font:600 17px var(--text);text-align:left}
.ask-add i{display:grid;place-items:center;flex:none;width:24px;height:24px;border-radius:50%;background:var(--accent);color:var(--accent-fg)}
.ask-add svg{width:15px;height:15px;stroke-width:3}
.ask-add:focus-visible{outline:2px solid var(--accent);outline-offset:-3px}
@media (min-width:900px){.ask-add{display:none}}
```
3. `TabBar.css`, antes de la última línea: con el botón, la barra deja su hueco.
```css
@media (max-width:899px) and (min-height:481px){
  .shell:has(.askbtn) .tab4{--tw:min(440px,calc(100% - 96px));left:max(16px,calc((100% - var(--tw) - 64px)/2))}
  :root.tab-min .shell:has(.askbtn) .tab4{width:calc(var(--tw) - 12px);left:max(16px,calc((100% - var(--tw) - 64px)/2))}
}
@media (max-width:359px) and (min-height:481px){.shell:has(.askbtn) .tab4{--tw:calc(100% - 78px);left:10px}:root.tab-min .shell:has(.askbtn) .tab4{width:var(--tw);left:10px}.shell:has(.askbtn) .tab4 button{font-size:10px;letter-spacing:-.02em}}
```
4. `LargeTitleHeader`: quita la propiedad `add`, el `.addbtn`, su CSS y el import de `Icon`. En las cuatro pantallas quita `add={…}`. En `estilos.css`, las dos reglas `.content:has(.addbtn) …` pasan a `.content:has(.ask-add) …`.
5. Fila «Añadir» (`import '../screens/Ask.css'` no hace falta: `App` ya carga `Ask`): `<button type="button" tabIndex={0} className="ask-add" onClick={() => setSheet(true)}><i aria-hidden="true"><Icon name="plus" /></i>Añadir tarea</button>` como primer hijo del `GroupedSection` de tareas:
   - Hoy: en «Tareas de hoy», si se puede editar (`onEdit`); `Today` necesita un `onAdd` nuevo (propiedad opcional) que `HoyScreen` pasa como `canEdit ? () => setSheet(true) : undefined`. Si no hay tareas y se muestra `EmptyState`, pon la fila dentro de un `<div className="group">` antes de él.
   - Tareas › Pendientes: solo en la sección de la persona `ME`, con `canEdit`. Si la vista está vacía, encima del `EmptyState` en un `<div className="group">`.
   - Compra: en «Por comprar» y, por pasillos, en el primero; con el texto «Añadir artículo». Con la lista vacía ya existe un botón: no añadas la fila.
6. `e2e/pedir.spec.ts`, exacto:
```ts
import { test, expect } from '@playwright/test'

test('pedir: una frase se convierte en propuestas y nada se guarda sin confirmar (AC-24)', async ({ page }) => {
  await page.goto('/#hoy')
  await page.getByRole('button', { name: 'Pedir o apuntar' }).click()
  const sheet = page.getByRole('dialog', { name: '¿Qué hace falta en casa?' })
  await sheet.getByLabel('Pide o apunta algo').fill('Falta leche de avena y que Leo saque la basura mañana')
  await sheet.getByRole('button', { name: 'Entender' }).click()
  const review = page.getByRole('dialog', { name: 'Esto es lo que he entendido' })
  await expect(review.getByText('Leche de avena')).toBeVisible()
  await expect(review.getByText('Sacar la basura')).toBeVisible()
  await review.getByRole('button', { name: 'Cancelar' }).click()
  await page.goto('/#compra')
  await expect(page.locator('main .row').getByText('Leche de avena')).toHaveCount(0)

  await page.getByRole('button', { name: 'Pedir o apuntar' }).click()
  await page.getByLabel('Pide o apunta algo').fill('Falta leche de avena y pan rallado')
  await page.getByLabel('Pide o apunta algo').press('Enter')
  await page.getByRole('checkbox', { name: 'Añadir Pan rallado' }).click()
  await page.getByRole('button', { name: 'Añadir 1', exact: true }).click()
  await expect(page.getByText('1 cosa añadida')).toBeVisible()
  await expect(page.locator('main .row').getByText('Leche de avena')).toBeVisible()
  await expect(page.locator('main .row').getByText('Pan rallado')).toHaveCount(0)
})

test('pedir: lo que no se entiende se explica y se puede elegir a mano', async ({ page }) => {
  await page.goto('/#hoy')
  await page.getByRole('button', { name: 'Pedir o apuntar' }).click()
  await page.getByLabel('Pide o apunta algo').fill('cena')
  await page.getByRole('button', { name: 'Entender' }).click()
  await expect(page.getByRole('alert')).toContainText('No lo he entendido')
  await page.getByRole('button', { name: 'Artículo' }).click()
  await expect(page.getByRole('dialog', { name: 'Nuevo artículo' })).toBeVisible()
})
```
Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 4 líneas (no lo escribas en ningún archivo) y la última debe ser exactamente:
ESTADO: HECHO
