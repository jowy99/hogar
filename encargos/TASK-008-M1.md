# TASK-008 (M1) · Revisión del menú en el dispositivo: alérgenos y repetición (REQ-12, AC-12)

Actúas como **agente de frontend**. Crea SOLO dos archivos nuevos: `prototype/src/core/menuCheck.ts` y `prototype/src/core/menuCheck.test.ts`. Lógica pura: sin React, sin DOM y sin IndexedDB. No leas otros archivos.

**Si una prueba falla, corrige el código: nunca cambies la aserción para que pase.** Si crees que una prueba está mal, déjala fallando y explícalo.

**Prohibido** escribir afirmaciones médicas («seguro», «apto», «sin riesgo»). Los textos dicen «contiene», «revisar» o «repetido».

## Tipos que ya existen (impórtalos de `./model`)
```ts
RecipeIngredient = { name: string; qty: number; unit: string }
Recipe = { id; name; servings; minutes; ingredients: RecipeIngredient[]; steps; photoIds; version }
Meal = { id; date: 'YYYY-MM-DD'; slot: 'comida' | 'cena'; recipeId?: string; title: string; servings; version }
DietaryRestriction = { kind: 'allergy' | 'intolerance' | 'diet'; label: string; strict: boolean }
MemberProfile = { id; accountId; restrictions: DietaryRestriction[]; tastes; consentAt; version }
```

## 1. Diccionario
Exporta `const ALLERGEN_KEYWORDS: Record<string, string[]>`. Clave = etiqueta normalizada de la restricción; valor = palabras que la delatan en un ingrediente. Como mínimo:
- `'frutos secos'`: almendra, avellana, nuez, nueces, anacardo, pistacho, piñon, pecana, macadamia
- `'cacahuete'`: cacahuete, mani
- `'gluten'`: trigo, harina, pan, pasta, cebada, centeno, avena, cuscus, seitan
- `'lactosa'` y `'leche'`: leche, nata, queso, mantequilla, yogur
- `'huevo'`: huevo, mayonesa
- `'marisco'`: gamba, langostino, mejillon, almeja, calamar, sepia, cigala
- `'pescado'`: merluza, bacalao, atun, salmon, sardina, anchoa, boqueron
- `'soja'`: soja, tofu
- `'sesamo'`: sesamo, tahini
- `'apio'`: apio
- `'mostaza'`: mostaza

Exporta `const AMBIGUOUS_KEYWORDS = ['salsa', 'caldo', 'pan rallado', 'especias', 'aliño', 'pesto', 'bechamel', 'rebozado', 'preparado']`.

## 2. `normalize(s: string): string`
Pasa a minúsculas, quita tildes (`normalize('NFD')` y quita `̀-ͯ`), y recorta espacios. «Piñón» → «pinon»: guarda también las claves y palabras normalizadas al comparar.

## 3. `checkRecipe(recipe: Recipe, restrictions: DietaryRestriction[]): RecipeFinding[]`
```ts
export interface RecipeFinding { kind: 'contains' | 'review'; restriction: string; ingredient: string; message: string }
```
Para cada restricción con clave en el diccionario (compara normalizado; si no está, usa la propia etiqueta como única palabra) y cada ingrediente:
- si el nombre normalizado contiene una palabra (como palabra o prefijo de palabra: «almendras» casa con «almendra», «pan» NO casa con «panceta» ni con «manzana»; usa límites de palabra al inicio) → `contains`, mensaje `` `Contiene ${ingrediente} (${restricción})` ``;
- si no, pero contiene una palabra ambigua → `review`, mensaje `` `Revisar ${ingrediente}: puede contener ${restricción}` ``.
Un ingrediente produce como mucho un hallazgo por restricción. `contains` gana a `review`.

## 4. `checkWeek(input): MenuIssue[]`
```ts
interface WeekInput {
  meals: Meal[]
  recipes: Recipe[]
  profiles: MemberProfile[]
  diners: (meal: Meal) => string[]     // accountIds que comen esa comida
  allowRepeat?: string[]               // recipeIds con repetición permitida esta semana («sopa martes y jueves»)
}
export type MenuIssue =
  | { kind: 'allergen'; mealId: string; accountId: string; finding: RecipeFinding }
  | { kind: 'review'; mealId: string; accountId: string; finding: RecipeFinding }
  | { kind: 'repeat'; mealId: string; recipeId: string; firstMealId: string; message: string }
```
- Comidas sin `recipeId` o con receta desconocida: no generan avisos.
- Alérgenos: por cada comensal con perfil, `checkRecipe` con sus restricciones; `contains` → `allergen`, `review` → `review`.
- Repetición: ordena las comidas por fecha y luego `comida` antes que `cena`. La segunda y siguientes con el mismo `recipeId` (no incluido en `allowRepeat`) → `repeat` con `firstMealId` = la primera y mensaje `` `${receta} ya está el ${día}` `` donde día es el nombre del día en español (lunes…domingo) de la primera.
- Resultado ordenado de forma estable: por orden de comida y luego `allergen`, `review`, `repeat`.

## 5. `isRecipeAllowed(recipe, restrictionsOfAll: DietaryRestriction[][]): boolean`
`false` si algún comensal tiene un hallazgo `contains`. (Lo usará el menú automático.)

## Pruebas (vitest), datos ficticios
Nora `n` alérgica a «Frutos secos» (strict), Leo `l` intolerante a «Lactosa».
- Receta con «Almendras laminadas» → `contains` para Nora; con «Salsa de la casa» → `review`; con «Panceta» y «Manzana» y restricción «Gluten» → ningún hallazgo; con «Pan rallado» y «Gluten» → `contains` (no `review`).
- Tildes: «Piñones» casa con «Frutos secos».
- Restricción fuera del diccionario («Kiwi») casa con «kiwi troceado».
- `checkWeek`: dos comidas de la misma receta en lunes y miércoles → un `repeat` con mensaje que menciona «lunes»; con `allowRepeat` con ese id → ninguno (AC-12: «sopa martes y jueves»).
- Comida con alérgeno para Nora pero Nora no está en `diners` → sin aviso.
- `isRecipeAllowed` falso con almendras y Nora; verdadero si solo hay `review`.
- Ningún `message` contiene «seguro» ni «apto».

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): tipos con `npm --prefix prototype run build 2>&1 | tail -20`; pruebas con `npm --prefix prototype test -- src/core/menuCheck.test.ts 2>&1 | tail -30`. Repite hasta que pasen.
