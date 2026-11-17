# TASK-013 (V4) · Tarjeta de receta RecipeCard (jerarquía, no formulario)

Actúas como **agente de frontend**. Crea SOLO `prototype/src/ui/RecipeCard/RecipeCard.tsx` y `RecipeCard.css`, y añade `export * from './RecipeCard/RecipeCard'` al final de `prototype/src/ui/index.ts`. No leas otros archivos.

**CSS solo con variables** (`var(--surface)`, `var(--line)`, `var(--fg)`, `var(--muted)`, `var(--accent)`, `var(--accent-fg)`, `var(--terra)`, `var(--warn)`, `var(--display)`, `var(--text)`). Ningún `#…` ni `rgb(…)`.

## Lo que ya existe
```tsx
import { RecipeArt } from '../RecipeArt/RecipeArt'   // <RecipeArt recipe={{ name, ingredients }} size="sm" />  → 72×72, redondeado 14px
import { Icon } from '../Icon/Icon'                  // <Icon name="plus" className="tiny" />
```

## API
```tsx
export function RecipeCard({ recipe, photoUrl, warning, onOpen, onAdd, addLabel = 'Añadir' }: {
  recipe: { id: string; name: string; minutes: number; servings: number; ingredients: { name: string }[] }
  photoUrl?: string
  warning?: string          // p. ej. «Contiene frutos secos»; se muestra en una línea propia
  onOpen: () => void
  onAdd?: () => void        // si no hay, no se pinta el botón
  addLabel?: string
})
```

## Estructura (regla de jerarquía: nada de «Etiqueta: valor»)
```tsx
<article className="rcard">
  <button type="button" className="rcard-main" onClick={onOpen}>
    <span className="rcard-t">{recipe.name}</span>
    <span className="rcard-meta">
      <span aria-label={`${recipe.minutes} minutos`}>⏱ {recipe.minutes} min</span>
      <span aria-hidden="true"> · </span>
      <span>{recipe.servings} raciones</span>
    </span>
    {warning && <span className="rcard-warn">{warning}</span>}
  </button>
  <div className="rcard-media">
    {photoUrl ? <img src={photoUrl} alt="" className="rcard-img" /> : <RecipeArt recipe={recipe} size="sm" />}
    {onAdd && <button type="button" className="rcard-add" onClick={onAdd} aria-label={`${addLabel} ${recipe.name}`}><Icon name="plus" className="tiny" />{addLabel}</button>}
  </div>
</article>
```
El «⏱» va dentro de un `<span aria-hidden="true">` y el texto accesible del grupo es «N minutos».

## CSS
- `.rcard { display: grid; grid-template-columns: minmax(0, 1fr) 88px; gap: 12px; align-items: center; margin: 0 16px; padding: 12px 12px 12px 16px; border-radius: 16px; background: var(--surface); border: 1px solid var(--line) }` y `.rcard + .rcard { margin-top: 10px }`.
- `.rcard-main { display: grid; gap: 4px; text-align: left; border: 0; background: none; padding: 0; color: var(--fg); min-width: 0; min-height: 44px; cursor: pointer }`.
- `.rcard-t { font: 600 18px/1.25 var(--display); overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden }`.
- `.rcard-meta { font-size: 14px; color: var(--muted); font-variant-numeric: tabular-nums }`.
- `.rcard-warn { font-size: 13px; font-weight: 600; color: var(--warn) }`.
- `.rcard-media { position: relative; display: grid; justify-items: center; padding-bottom: 14px }` (deja sitio al botón que monta sobre el borde).
- `.rcard-img { width: 72px; height: 72px; border-radius: 14px; object-fit: cover }`.
- `.rcard-add { position: absolute; bottom: 0; left: 50%; transform: translateX(-50%); display: inline-flex; align-items: center; gap: 4px; min-height: 32px; padding: 0 12px; border-radius: 999px; border: 0; background: var(--accent); color: var(--accent-fg); font: 600 14px var(--text); white-space: nowrap; box-shadow: 0 2px 6px color-mix(in srgb, var(--fg) 18%, transparent) }`. Como mide menos de 44 px de alto, añade `.rcard-add::after { content: ''; position: absolute; inset: -6px 0 }`.
- `.rcard-main:focus-visible, .rcard-add:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; border-radius: 8px }`.
- `@media (hover: hover) { .rcard:hover { border-color: color-mix(in srgb, var(--line), var(--accent) 30%) } }`.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): tipos con `npm --prefix prototype run build 2>&1 | tail -20`. Repite hasta que compile.
