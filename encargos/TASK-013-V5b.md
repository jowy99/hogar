# TASK-013 (V5b) · Catálogo de recetas con búsqueda, filtros y tarjetas

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/screens/RecetasScreen.tsx` (líneas 1-63, la lista; **no toques `RecipeDetail`**) y añade reglas al final de `prototype/src/screens/RecetasScreen.css`. No leas otros archivos.

## Lo que ya existe
```tsx
// '../ui': ChipBar({ label, children }), Chip({ label, selected, onToggle }), RecipeCard({ recipe, photoUrl?, warning?, onOpen, onAdd?, addLabel? })
// '../core/recipeFilter': filterRecipes(recipes, { query, filter, householdRestrictions }), FILTER_LABEL, type RecipeFilter
// '../core/menuCheck': checkRecipe(recipe, restrictions): { kind: 'contains' | 'review'; restriction: string; ingredient: string; message: string }[]
// estado: s.profiles: { accountId; restrictions: DietaryRestriction[] }[]
```

## Cambios en la lista (función `RecetasScreen`, rama que no es `detail`)
1. Estados nuevos: `const [query, setQuery] = useState('')` y `const [filter, setFilter] = useState<RecipeFilter>('todas')`.
2. `const restrictions = s.profiles.map((p) => p.restrictions).filter((r) => r.length > 0)`.
3. `const shown = filterRecipes(s.recipes, { query, filter, householdRestrictions: restrictions })`.
4. Debajo de `RecipeEditorSheet`, si hay recetas:
```tsx
<div className="rsearch">
  <label className="vh" htmlFor="rq">Buscar recetas</label>
  <input id="rq" type="search" placeholder="Buscar por nombre o ingrediente" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" enterKeyHint="search" />
</div>
<ChipBar label="Filtrar recetas">
  {(Object.keys(FILTER_LABEL) as RecipeFilter[]).map((f) => <Chip key={f} label={FILTER_LABEL[f]} selected={filter === f} onToggle={() => setFilter(f)} />)}
</ChipBar>
```
5. Sustituye el bloque `<div className="group">{s.recipes.map(...ListRow...)}</div>` por:
```tsx
<div className="rlist">
  {shown.map((recipe) => {
    const photos = photosOf(s, recipe.id)
    const photo = photos[photos.length - 1]
    const photoUrl = photo ? s.photoUrls[photo.id] : undefined
    const hit = restrictions.flatMap((r) => checkRecipe(recipe, r)).find((f) => f.kind === 'contains')
    return <RecipeCard key={recipe.id} recipe={recipe} photoUrl={photoUrl} warning={hit ? `Contiene ${hit.restriction.toLowerCase()}` : undefined} onOpen={() => { location.hash = `recetas/${recipe.id}` }} />
  })}
</div>
{shown.length === 0 && <EmptyState text="Ninguna receta coincide." action={<TextButton onClick={() => { setQuery(''); setFilter('todas') }}>Quitar filtros</TextButton>} />}
```
6. Ajusta los imports (añade `Chip`, `ChipBar`, `RecipeCard`, `filterRecipes`, `FILTER_LABEL`, `RecipeFilter`, `checkRecipe`) y **quita** los que dejen de usarse. No dejes dos `import … from '../ui'`: únelos en uno.

## CSS (añadir al final de `RecetasScreen.css`, solo variables)
```css
.rsearch{margin:4px 16px 4px}
.rsearch input{width:100%;min-height:44px;padding:0 14px;border-radius:12px;border:0;background:var(--fill);color:var(--fg);font:17px var(--text)}
.rsearch input::placeholder{color:var(--muted)}
.rsearch input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.rlist{display:grid;gap:10px;padding:8px 0 24px}
.rlist .rcard + .rcard{margin-top:0}
@media (min-width:900px){.rlist{grid-template-columns:repeat(2,minmax(0,1fr));padding-inline:16px}.rlist .rcard{margin:0}}
```

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): tipos con `npm --prefix prototype run build 2>&1 | tail -20`; y `npm --prefix prototype run lint 2>&1 | tail -20`. Repite hasta que compile sin errores.
