# TASK-023 (C1) · Un color por receta en el borde de las comidas

Archivos: `prototype/src/core/model.ts`, `prototype/src/screens/RecipeEditorSheet.tsx` y `.css`, `prototype/src/screens/WeekGrid.tsx` y `.css`, `prototype/src/screens/MenuScreen.tsx`, `prototype/src/ui/RecipeCard/RecipeCard.tsx` y `.css`. Un archivo cada vez; lee solo lo que citas.

Colores: `RECIPE_COLORS` y el tipo `RecipeColor` de `prototype/src/themes/temas.ts` (rojo, naranja, ambar, lima, verde, turquesa, celeste, azul, violeta, fucsia, rosa, gris). Cada uno tiene su variable CSS `--rc-<nombre>`, válida en claro y oscuro.

1. `model.ts`: en `Recipe`, `color?: RecipeColor` (import type desde `../themes/temas`).
2. `RecipeEditorSheet.tsx`: estado `color` (`RecipeColor | undefined`), cargado de la receta al abrir y `undefined` al crear; se envía al guardar (crear y editar) como `color`. Debajo del nombre, este bloque:
```tsx
<fieldset className="rc-pick">
  <legend>Color en el menú</legend>
  <label className="rc-item"><input type="radio" name="rc" checked={!color} onChange={() => setColor(undefined)} /><span className="rc-dot rc-auto" aria-hidden="true" /><span className="vh">El del tema</span></label>
  {RECIPE_COLORS.map((c) => (
    <label key={c} className="rc-item"><input type="radio" name="rc" checked={color === c} onChange={() => setColor(c)} /><span className="rc-dot" style={{ background: `var(--rc-${c})` }} aria-hidden="true" /><span className="vh">{c === 'ambar' ? 'ámbar' : c}</span></label>
  ))}
</fieldset>
```
   Si al editar se quita el color, guarda `color: undefined`.
3. `RecipeEditorSheet.css`, al final:
```css
.rc-pick{border:0;margin:var(--sp-4) var(--gutter) 0;padding:0;display:flex;flex-wrap:wrap;gap:4px;min-width:0}
.rc-pick legend{padding:0 0 4px;font-size:14px;color:var(--muted)}
.rc-item{position:relative;width:44px;height:44px;display:grid;place-items:center;cursor:pointer}
.rc-item input{position:absolute;inset:0;opacity:0;margin:0;cursor:pointer}
.rc-dot{width:30px;height:30px;border-radius:50%}
.rc-auto{background:linear-gradient(135deg,var(--c-menu) 50%,var(--surface) 50%);box-shadow:inset 0 0 0 2px var(--c-menu)}
.rc-item:has(:checked) .rc-dot{box-shadow:0 0 0 3px var(--bg),0 0 0 5.5px var(--fg)}
.rc-item:has(:focus-visible) .rc-dot{outline:2px solid var(--accent);outline-offset:7px}
```
4. `WeekGrid.tsx`: nueva prop `colorOf: (meal: Meal) => string | undefined`. En el botón de cada comida (no en los vacíos) añade `style={{ '--rc': colorOf(meal) } as CSSProperties}`. Importa `CSSProperties` de react.
   `WeekGrid.css`: en `.wslot` quita `inset 3px 0 0 var(--c-menu),` de las TRES reglas con box-shadow, añade a `.wslot` `position:relative;padding-left:20px` y después:
```css
/* Franja del color de la receta: separada del borde para que la curva no la deforme. */
.wslot:not(.empty)::before{content:"";position:absolute;left:8px;top:10px;bottom:10px;width:4px;border-radius:2px;background:var(--rc,var(--c-menu))}
```
5. `MenuScreen.tsx`: `const colorOf = (m: Meal) => { const c = s.recipes.find((r) => r.id === m.recipeId)?.color; return c ? `var(--rc-${c})` : undefined }`; pásalo a `WeekGrid`. En la lista móvil, el icono `leading` de cada comida pasa a `<span className="rc-bar" style={{ background: colorOf(m) ?? 'var(--c-menu)' }} aria-hidden="true" />` y en `MenuScreen.css` añade `.rc-bar{width:4px;align-self:stretch;min-height:36px;border-radius:2px;flex:none}`.
6. `RecipeCard.tsx`: si `recipe.color`, en el contenedor `.rcard` `style={{ '--rc': `var(--rc-${recipe.color})` } as CSSProperties}`; en el CSS, `.rcard{position:relative}` y `.rcard[style]::before{content:"";position:absolute;left:8px;top:14px;bottom:14px;width:4px;border-radius:2px;background:var(--rc)}` y `.rcard[style]{padding-left:22px}`. Si el tipo de la prop `recipe` no incluye `color`, añádelo como opcional.

Comprueba con `npm --prefix prototype run check`. Si una prueba falla, corrige el código, nunca la aserción. Resume en 5 líneas.
