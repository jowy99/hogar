# TASK-013 (T2) · Plantillas de semana en la pantalla Menú (REQ-23, AC-23)

Actúas como **agente de frontend**. Crea `prototype/src/state/templates.ts` y `prototype/src/screens/TemplateSheet.tsx`, y haz **un cambio pequeño** en `prototype/src/screens/MenuScreen.tsx` (punto 3). No leas otros archivos salvo las líneas 1-15 y la línea con `<LargeTitleHeader` de `MenuScreen.tsx`.

Provisional: las plantillas se guardan **en este dispositivo** (`localStorage`). Sincronizarlas con el hogar necesita un cambio de contrato que se hará en la integración.

## Lo que ya existe
```ts
// '../core/weekTemplate': templateFromWeek(name, weekDates, meals) → WeekTemplate; applyTemplate(t, weekDates, existing, { replace? }) → { create: NewMeal[]; replace: { meal: Meal; with: NewMeal }[]; skipped: { date; slot; existingTitle }[] }
// WeekTemplate = { name: string; meals: TemplateMeal[] }
// '../state/store': useStore() (s.meals), addMeal(newMeal), updateMeal(meal, patch)
// '../state/dates': WEEK, dayLabel(date)
// '../ui': Sheet({ open, title, onCancel, onConfirm?, confirmLabel?, children }), FormRow({ label, children }), GroupedSection, ListRow({ title, subtitle?, onClick? }), Chip, ChipBar
```

## 1. `state/templates.ts`
```ts
export interface SavedTemplate extends WeekTemplate { id: string; createdAt: string }
export function loadTemplates(): SavedTemplate[]            // lee 'plantillas-menu' de localStorage; si falla o no es un array válido → []
export function saveTemplate(t: WeekTemplate): SavedTemplate // añade con id = crypto.randomUUID() y createdAt = new Date().toISOString(); guarda; devuelve la nueva
export function deleteTemplate(id: string): void
```
Todas las lecturas y escrituras de `localStorage` dentro de `try/catch` (en modo privado puede fallar: entonces no guarda y no rompe).

## 2. `screens/TemplateSheet.tsx`
`export function TemplateSheet({ open, onClose }: { open: boolean; onClose: () => void })`
- Estados: `list` (de `loadTemplates()` al abrir), `name` (string), `chosen: SavedTemplate | null`, `replace` (boolean), `message` (string).
- Sin plantilla elegida, la hoja (`title="Plantillas"`, sin botón de confirmar) muestra:
  - `FormRow label="Nombre"` con un `input` y debajo un botón de texto «Guardar esta semana como plantilla» que llama a `saveTemplate(templateFromWeek(name, WEEK, s.meals))`, refresca `list` y pone `message` «Plantilla guardada.». Si la semana no tiene comidas, `message` «Esta semana no tiene comidas que guardar.» y no guarda.
  - `GroupedSection header="Tus plantillas"` con un `ListRow` por plantilla: `title={t.name}`, `subtitle={`${t.meals.length} comidas`}`, `onClick={() => setChosen(t)}`. Si no hay: `<p className="hint">Aún no has guardado ninguna.</p>`.
- Con plantilla elegida (`title={chosen.name}`, `confirmLabel` = «Aplicar», `onConfirm` = aplicar):
  - Calcula `const plan = applyTemplate(chosen, WEEK, s.meals, { replace })`.
  - Texto: `` `Se añadirán ${plan.create.length} comidas.` `` y, si hay `plan.skipped.length > 0` y `!replace`, `GroupedSection header="Ya ocupados (no se tocan)"` con `ListRow title={`${dayLabel(date)} · ${slot === 'comida' ? 'Comida' : 'Cena'}`} subtitle={existingTitle}`.
  - `ChipBar` con `Chip label="Sustituir las comidas que ya hay" selected={replace} onToggle=…`. Si `replace`, `GroupedSection header="Se sustituyen"` con las de `plan.replace` (título existente → nuevo).
  - Un botón de texto «Volver» (`setChosen(null)`) y otro «Borrar plantilla» (`deleteTemplate`, refresca la lista y vuelve).
  - **Aplicar**: con `busy` y `try/finally`, `await addMeal(m)` por cada `create` y `await updateMeal(r.meal, r.with)` por cada `replace` (solo si `replace`); después `onClose()`.
- Al cerrar, reinicia `chosen`, `replace` y `message`.

## 3. `MenuScreen.tsx`
Estado `const [templatesOpen, setTemplatesOpen] = useState(false)`. En `LargeTitleHeader`, la prop `actions` pasa a ser un fragmento con **dos** botones: el que ya hay («Proponer») y antes `<HeaderButton label="Plantillas" onClick={() => setTemplatesOpen(true)} />`. Al final, junto a las otras hojas: `<TemplateSheet open={templatesOpen} onClose={() => setTemplatesOpen(false)} />`.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run lint 2>&1 | tail -20`.
