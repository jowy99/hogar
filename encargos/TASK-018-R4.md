# TASK-018 (R4) · Avisar de cómo cambia la compra al editar una receta

Actúas como **agente de frontend**. Cambia SOLO `prototype/src/screens/RecipeEditorSheet.tsx` y `prototype/src/screens/RecetasScreen.tsx`. No crees CSS ni archivos nuevos. Lee solo lo que se cita.

## Lo que ya existe
```ts
import { shoppingImpact, describeImpact, type ImpactLine } from '../core/shoppingImpact'
// shoppingImpact(meals: Meal[], before: Recipe, after: Recipe, today: string): ImpactLine[]  — [] si la compra no cambia
// describeImpact(line: ImpactLine): string  — «Lentejas: 300 g → 400 g»
import { TODAY } from '../state/dates'
import { Banner, TextButton } from '../ui'   // ya importados en RecetasScreen
```

## 1. `RecipeEditorSheet.tsx` (líneas 1-80)
- Añade a las props del componente `onSaved?: (before: Recipe, after: Recipe) => void`.
- En `save`, cambia `if (recipe) await updateRecipe(recipe, result.recipe)` por:
  ```ts
  if (recipe) { await updateRecipe(recipe, result.recipe); onSaved?.(recipe, { ...recipe, ...result.recipe }) }
  ```

## 2. `RecetasScreen.tsx` (función `RecipeDetail`)
- Estado nuevo: `const [impact, setImpact] = useState<ImpactLine[]>([])`.
- En `<RecipeEditorSheet open={editing} recipe={recipe} … />` añade `onSaved={(before, after) => setImpact(shoppingImpact(s.meals, before, after, TODAY))}`.
- Justo después de `<RecipeEditorSheet … />` (antes del aviso de versión antigua si lo hay), pinta:
  ```tsx
  {impact.length > 0 && (
    <Banner tone="info" actions={<>
      <TextButton onClick={() => { location.hash = 'compra' }}>Ver la compra</TextButton>
      <TextButton onClick={() => setImpact([])}>Entendido</TextButton>
    </>}>
      La compra de las próximas comidas cambia: {impact.map(describeImpact).join('; ')}.
    </Banner>
  )}
  ```
- No cambies nada más.

## Comprobar
`npm --prefix prototype run check`. Todo debe pasar. Al terminar, resume en 5 líneas.
