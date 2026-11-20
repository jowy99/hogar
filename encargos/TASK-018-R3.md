# TASK-018 (R3) · Ver la receta tal como era en una comida pasada

Actúas como **agente de frontend**. Cambia SOLO `prototype/src/screens/RecetasScreen.tsx` y `prototype/src/screens/MenuScreen.tsx`. No crees CSS ni archivos nuevos. Lee solo las líneas que se citan aquí.

## Lo que ya existe
```ts
import { recipeAt } from '../core/recipeRevisions'   // recipeAt(recipe: Recipe, date: 'AAAA-MM-DD'): Recipe — la receta tal como era ese día (o la misma si no cambió)
import { dayLabel } from '../state/dates'            // dayLabel('2026-11-09') → 'Lunes 9'
import { Banner, TextButton } from '../ui'           // <Banner tone="info" actions={...}>texto</Banner>; <TextButton onClick={fn}>texto</TextButton>
```

## 1. `RecetasScreen.tsx` (líneas 1-40 y 75-110)
1. `parseHash` acepta también `recetas/<id>@<fecha>`. Cambia su tipo de retorno a `{ view: 'list'; recipeId?: undefined; date?: undefined } | { view: 'detail'; recipeId: string; date?: string }`. Separa con `const [id, date] = hash.slice('recetas/'.length).split('@')` y devuelve `{ view: 'detail', recipeId: id, date }` (si `date` está vacío, `undefined`).
2. En `RecetasScreen`, donde hoy hace `return <RecipeDetail recipe={recipe} s={s} />`:
   ```tsx
   const shown = hashState.date ? recipeAt(recipe, hashState.date) : recipe
   return <RecipeDetail key={`${recipe.id}@${shown.version}`} recipe={shown} s={s} oldDate={shown !== recipe ? hashState.date : undefined} />
   ```
3. `RecipeDetail` recibe la prop nueva `oldDate?: string`. Cuando existe:
   - En `LargeTitleHeader`, `actions` pasa a ser `undefined` (no se edita una versión antigua).
   - Justo después de `<RecipeEditorSheet … />` y antes de `<div className="rdetail">`, pinta:
     ```tsx
     {oldDate && (
       <Banner tone="info" actions={<TextButton onClick={() => { location.hash = `recetas/${recipe.id}` }}>Ver la versión actual</TextButton>}>
         Así era la receta el {dayLabel(oldDate).toLowerCase()}. Después se cambió.
       </Banner>
     )}
     ```
   - No cambies nada más de `RecipeDetail`.

## 2. `MenuScreen.tsx`
Solo dos cambios, para que el enlace lleve la fecha de la comida:
- Línea ~198: `onClick={recipe ? () => onOpenRecipe(recipe.id) : edit}` → `onClick={recipe ? () => onOpenRecipe(`${recipe.id}@${meal.date}`) : edit}`
- Línea ~221: `if (r) onOpenRecipe(r.id)` → `if (r) onOpenRecipe(`${r.id}@${meal.date}`)`

## Comprobar
`npm --prefix prototype run check` (tipos, lint y pruebas). Todo debe pasar. Al terminar, resume en 5 líneas.
