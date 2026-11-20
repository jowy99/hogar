# TASK-019 (CK1) · Recetas sin pasos y lista de ingredientes en modo cocina

Cambia SOLO `prototype/src/screens/CookMode.tsx`, `prototype/src/screens/CookMode.css` y `prototype/src/screens/RecetasScreen.tsx`. Lee solo las líneas citadas.

## Problema
El editor permite guardar una receta sin pasos. Entonces «Cocinar» abre una tarjeta vacía con «Paso 1 de 0» y la pestaña «Pasos» sale en blanco.

## 1. `RecetasScreen.tsx` (función `RecipeDetail`, líneas ~80-190)
- Añade `const hasSteps = recipe.steps.length > 0` al principio de la función.
- El botón `<button type="button" className="abtn primary rcook" …>Cocinar</button>` solo se pinta si `hasSteps`.
- `<BottomActions primary={{ label: 'Cocinar', … }} />` solo se pinta si `hasSteps`.
- En la pestaña de pasos, dentro de `<GroupedSection header="Pasos">`: si `!hasSteps`, en lugar de `<ol className="steps">…</ol>` pinta `<p className="hint">Esta receta aún no tiene pasos. Añádelos con «Editar».</p>`.

## 2. `CookMode.tsx` (líneas 128-138)
- Importa `import { formatAmount } from '../core/amount'` (`formatAmount({ qty, unit })` → «1 kg», «2 cucharadas»).
- Cambia el bloque de ingredientes del paso: el contenedor `<div className="cook-ingredients">` se queda; dentro, después del `<h4>`, usa `<ul className="cook-ingredient-list">` y por cada ingrediente
  `<li key={\`${ing.name}-${idx}\`} className="cook-ingredient">{formatAmount({ qty: scaleQty(ing.qty, recipe.servings, servings), unit: ing.unit })} {ing.name}</li>`
  (sustituye al `<p key={idx} …>`).

## 3. `CookMode.css`
Añade después de la regla `.cook-ingredient { … }`:
```css
.cook-ingredient-list {
  list-style: none;
  margin: 0;
  padding: 0;
}
```

## Comprobar
`npm --prefix prototype run check` (todo debe pasar). Resume en 5 líneas.
