# TASK-026 (I3) · Pedir en el centro de la barra y Recetas dentro de Menú
FILES: prototype/src/App.tsx prototype/src/ui/TabBar/TabBar.tsx prototype/src/ui/TabBar/TabBar.css prototype/src/ui/LargeTitleHeader/LargeTitleHeader.tsx prototype/src/ui/LargeTitleHeader/LargeTitleHeader.css prototype/src/screens/MenuScreen.tsx prototype/src/screens/RecetasScreen.tsx prototype/src/screens/Ask.css prototype/src/screens/HoyScreen.tsx prototype/src/screens/TareasScreen.tsx prototype/src/screens/CompraScreen.tsx prototype/src/themes/estilos.css prototype/e2e/offline.spec.ts prototype/e2e/pedir.spec.ts
E2E: pedir|responsive|teclado|offline|[Cc]ompra|crear y editar|#hoy|#tareas|#recetas|#menu|escritorio|editar una|catálogo y detalle
COMMIT: feat(pedir): botón en el centro de la barra y Recetas dentro de Menú
PATCH:
PRE:

Decisión del usuario: la barra móvil tiene Hoy, Tareas, pedir, Menú y Compra; misma altura (64 px, 54 al bajar). Recetas pasa dentro de Menú con un selector, como «Hoy / Semana». Cópialo. No leas `REGLAS-UI.md`, sin imágenes, git ni documentos. Si una prueba existente falla, corrige el código; solo puedes cambiar `offline.spec.ts` en el paso 7.
1. `TabBar.tsx`: propiedad nueva `center?: { label: string; icon: ReactNode; onClick: () => void }`. Con `center`, `<nav>` lleva `data-center` y, tras el segundo botón de `items`, pinta `<button type="button" tabIndex={0} className="tab4-ask" aria-label={center.label} onClick={() => { expand(); center.onClick() }}><i aria-hidden="true">{center.icon}</i></button>` (recorre `items` con `Fragment` y su `key`). La lente añade `data-after={(center && index > 1) || undefined}`. No cambies lo demás.
2. `TabBar.css`: tras la regla `.tab4 nav{…}`:
```css
.tab4 nav[data-center]{--ask:60px;grid-template-columns:repeat(2,minmax(0,1fr)) var(--ask) repeat(2,minmax(0,1fr))}
.tab4 nav[data-center] .tab4-lens{width:calc((100% - var(--ask))/4)}
.tab4 nav[data-center] .tab4-lens[data-after]{translate:calc(var(--i)*100% + var(--ask)) 0}
.tab4 .tab4-ask i{display:grid;place-items:center;width:50px;height:46px;border-radius:999px;background:var(--accent);color:var(--accent-fg);transition:height .3s}
.tab4 .tab4-ask svg{width:25px;height:25px}
:root.tab-min .tab4 .tab4-ask i{height:40px}
.tab4 .tab4-ask:active i{opacity:.82}
@media (max-height:480px) and (max-width:899px){.tab4 .tab4-ask i{height:38px}}
```
3. `App.tsx`: `const [asking, setAsking] = useState(false)`; importa `Ask` y `AskMark` de `./screens/Ask`. `<TabBar items={NAV.filter((n) => n.id !== 'recetas')} value={tab === 'recetas' ? 'menu' : tab} onChange={go} center={s.accessRevoked || s.copyExpired ? undefined : { label: 'Pedir o apuntar', icon: <AskMark />, onClick: () => setAsking(true) }} />` y detrás `<Ask open={asking} onClose={() => setAsking(false)} />`. `Sidebar` sigue con las cinco. Efecto: con `(e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'`, si no hay `.sheet.open` ni `.cook`, `e.preventDefault()` y `setAsking(true)`; limpia el listener.
4. Selector: en `MenuScreen` (justo tras `LargeTitleHeader`) y en el catálogo de `RecetasScreen` (justo tras el suyo): `<div className="mr-switch"><SegmentedControl label="Menú o recetas" value="menu" onChange={(v) => { if (v === 'recetas') location.hash = 'recetas' }} options={[{ value: 'menu', label: 'Semana' }, { value: 'recetas', label: 'Recetas' }]} /></div>` (en Recetas, `value="recetas"` y va a `'menu'`). En `estilos.css`: `@media (min-width:900px){.mr-switch{display:none}}`.
5. `LargeTitleHeader`: quita la propiedad `add`, el `.addbtn`, su CSS y el import de `Icon`; quita `add={…}` en las pantallas. En `estilos.css`, las reglas `.content:has(.addbtn) …` pasan a `.content:has(.ask-add) …`.
6. Fila «Añadir». En `Ask.css`, al final:
```css
.ask-add{display:flex;align-items:center;gap:var(--sp-3);width:100%;min-height:56px;padding:0 var(--sp-4);border:0;border-bottom:1px solid var(--sep);background:var(--surface);color:var(--accent);font:600 17px var(--text);text-align:left}
.ask-add i{display:grid;place-items:center;flex:none;width:24px;height:24px;border-radius:50%;background:var(--accent);color:var(--accent-fg)}
.ask-add svg{width:15px;height:15px;stroke-width:3}
.ask-add:focus-visible{outline:2px solid var(--accent);outline-offset:-3px}
@media (min-width:900px){.ask-add{display:none}}
```
   `<button type="button" tabIndex={0} className="ask-add" onClick={() => setSheet(true)}><i aria-hidden="true"><Icon name="plus" /></i>Añadir tarea</button>` como primer hijo del `GroupedSection`: en Hoy («Tareas de hoy», con una propiedad nueva `onAdd` de `Today`, solo si se puede editar; sin tareas, dentro de un `<div className="group">` antes del `EmptyState`); en Tareas › Pendientes, en la sección de `ME` con `canEdit` (vista vacía: en un `<div className="group">` encima del `EmptyState`); en Compra, «Añadir artículo» en «Por comprar» o en el primer pasillo (con la lista vacía ya hay botón: no la añadas).
7. `offline.spec.ts`, función `goRecetas` (línea 15): `await page.getByRole('button', { name: 'Recetas' }).click()` pasa a dos líneas: `await page.getByRole('button', { name: 'Menú', exact: true }).click()` y `await page.getByRole('button', { name: 'Recetas', exact: true }).click()`. Nada más.
8. `e2e/pedir.spec.ts`, exacto:
```ts
import { test, expect } from '@playwright/test'

test('pedir: una frase se convierte en propuestas y nada se guarda sin confirmar (AC-24)', async ({ page }) => {
  await page.goto('/#hoy')
  await page.getByRole('button', { name: 'Pedir o apuntar' }).click()
  const sheet = page.getByRole('dialog', { name: '¿Qué hace falta en casa?' })
  await sheet.getByLabel('Pide o apunta algo').fill('Falta leche de avena y que Leo saque la basura mañana')
  await sheet.getByRole('button', { name: 'Entender' }).click()
  const review = page.getByRole('dialog', { name: 'Esto es lo que he entendido' })
  await expect(review.getByText('Leche de avena', { exact: true })).toBeVisible()
  await expect(review.getByText('Sacar la basura', { exact: true })).toBeVisible()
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

test('menú y recetas comparten pestaña y se alternan con el selector', async ({ page }) => {
  await page.goto('/#menu')
  const tabs = page.getByRole('navigation', { name: 'Secciones' })
  await expect(tabs.getByRole('button', { name: 'Menú' })).toHaveAttribute('aria-current', 'page')
  await page.getByRole('button', { name: 'Recetas', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Recetas', exact: true })).toBeVisible()
  await expect(tabs.getByRole('button', { name: 'Menú' })).toHaveAttribute('aria-current', 'page')
  await page.getByRole('button', { name: 'Semana', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Menú', exact: true })).toBeVisible()
})
```
Comprueba con `npm --prefix prototype run check`.
PISTA DEL DIRECTOR: casi todo está hecho y bien; NO rehagas nada. Falta solo: (1) `RecetasScreen.tsx` línea 54: quitar la propiedad `add={…}` de `LargeTitleHeader`; (2) paso 7, `e2e/offline.spec.ts` línea 15; (3) paso 8, crear `e2e/pedir.spec.ts` con el texto exacto. Después `npm --prefix prototype run check` y acaba.

PISTA DEL DIRECTOR (2), corrige a la anterior: FALTA el paso 6. Se quitaron los botones «Añadir» de la cabecera y no se pusieron las filas, por eso fallan `offline` y `teclado`. Haz solo esto:
- `HoyScreen.tsx`: `function Today({ s, onEdit, onTurn }` pasa a `function Today({ s, onEdit, onTurn, onAdd }` con `onAdd?: () => void` en su tipo; en `<Today …/>` añade `onAdd={canEdit ? () => setSheet(true) : undefined}`. Justo después de `<GroupedSection header="Tareas de hoy"…>` (primer hijo): `{onAdd && <button type="button" tabIndex={0} className="ask-add" onClick={onAdd}><i aria-hidden="true"><Icon name="plus" /></i>Añadir tarea</button>}`. En la rama sin tareas, justo antes de `<EmptyState text="Nada pendiente para hoy." />`: `{onAdd && <div className="group"><button …igual…>Añadir tarea</button></div>}`. Añade `Icon` al import de `../ui` si falta.
- `TareasScreen.tsx`: primer hijo de `<GroupedSection key={member.id} …>`: `{canEdit && member.id === ME && <button type="button" tabIndex={0} className="ask-add" onClick={() => setSheet(true)}><i aria-hidden="true"><Icon name="plus" /></i>Añadir tarea</button>}` (añade `Icon` al import).
- `CompraScreen.tsx`: primer hijo del `GroupedSection header="Por comprar"` y, por pasillos, del primer grupo (índice 0 del map): el mismo botón con «Añadir artículo».
- `App.tsx`, atajo: la condición de salida es `if (document.querySelector('.sheet.open, .cook')) return` (mira el documento, no el foco), y va después de comprobar la tecla.

Tu respuesta final es un mensaje de 4 líneas (no lo escribas en ningún archivo) y la última debe ser exactamente:
ESTADO: HECHO
