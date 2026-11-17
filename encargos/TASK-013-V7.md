# TASK-013 (V7) · Detalle de receta con imagen, datos y pestañas

Actúas como **agente de frontend**. Modifica SOLO la función `RecipeDetail` de `prototype/src/screens/RecetasScreen.tsx` (desde `function RecipeDetail` hasta el final del archivo) y añade reglas al final de `prototype/src/screens/RecetasScreen.css`. **No toques** la función `RecetasScreen` ni `parseHash`. Lee solo el archivo desde la línea `function RecipeDetail` y las líneas 1-10 (imports).

## Lo que ya existe
```tsx
// '../ui': RecipeArt({ recipe, size: 'sm' | 'lg' }), StatRow({ children }), StatTile({ icon, label, children }), Stepper({ value, min?, max?, onChange, label, unit? }), SegmentedControl({ options, value, onChange, label }), GroupedSection, ListRow({ title, trailing?, checked?, onCheck? }), LargeTitleHeader, HeaderButton, Icon
// '../core/dishKind': dishKind(recipe), DISH_LABEL
// '../core/cookTimers': scaleQty(qty, from, to)   ← si aún no existe este archivo, conserva la función scaleQty local actual
```
Iconos disponibles: cal, list, fork, cart, book, plus, minus, chev, check, close, cloud, pencil, arrow, person, trash, gear, camera.

## Nueva estructura de `RecipeDetail` (de arriba abajo)
1. `LargeTitleHeader` igual que ahora (volver y Editar), pero **sin** `subtitle` (los datos pasan a las teselas).
2. **Imagen**: `<div className="rhero">` con la última foto (`<img src=… alt={`Foto de ${recipe.name}`} />`) o, si no hay, `<RecipeArt recipe={recipe} size="lg" />`.
3. **Teselas**: 
```tsx
<StatRow>
  <StatTile icon="cal" label="Tiempo">{recipe.minutes} min</StatTile>
  <StatTile icon="person" label="Raciones"><Stepper value={servings} min={1} max={20} onChange={setServings} label="Raciones" /></StatTile>
  <StatTile icon="fork" label="Tipo">{DISH_LABEL[dishKind(recipe)]}</StatTile>
</StatRow>
```
4. **Pestañas**: estado `tab: 'ing' | 'pasos'` (inicial `'ing'`) y `<SegmentedControl label="Contenido de la receta" value={tab} onChange={setTab} options={[{ value: 'ing', label: 'Ingredientes' }, { value: 'pasos', label: 'Pasos' }]} />`.
5. Si `tab === 'ing'`: `GroupedSection header={`${recipe.ingredients.length} ingredientes`}` con un `ListRow` por ingrediente: `title` = nombre, `trailing` = cantidad escalada con unidad (como ahora), `checked` y `onCheck` con un estado local `Set<number>` de índices marcados («ya lo tengo»). Debajo, si hay alguno marcado: `<p className="hint">{n} de {total} preparados.</p>`.
6. Si `tab === 'pasos'`: la lista `<ol className="steps">` actual, pero cada `<li>` con `<span className="step-n" aria-hidden="true">{i + 1}</span><span>{step}</span>`.
7. **Fotos**: la sección de fotos actual (galería y «Añadir foto»), sin cambios, al final.
8. Borra el bloque antiguo `<div className="group servings">…</div>` (el stepper viejo): ahora está en las teselas.

## CSS (añadir al final de `RecetasScreen.css`, solo variables)
```css
.rhero{margin:4px 16px 0;border-radius:18px;overflow:hidden;aspect-ratio:16/10;background:var(--fill)}
.rhero img{width:100%;height:100%;object-fit:cover;display:block}
.rhero .rart-lg{height:100%}
.steps li{display:grid;grid-template-columns:28px minmax(0,1fr);gap:10px;align-items:start}
.steps{list-style:none;padding-left:16px}
.step-n{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--tint-bg);color:var(--accent);font-weight:700;font-size:14px}
@media (min-width:900px){.rhero{max-width:720px}}
```

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run lint 2>&1 | tail -20`.
