# TASK-005 (C2b) · Correcciones de comidas completas

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/screens/MealSheet.tsx` y `prototype/src/screens/MenuScreen.tsx`. No leas otros archivos.

## `MealSheet.tsx`
1. **Regresión:** `if (kind === 'cocinar' && !recipeId) { setError('Elige una receta o escribe qué se come.') … }` impide guardar una comida sin receta aunque se haya escrito qué se come. La condición correcta es `kind === 'cocinar' && !recipe && !note.trim()`.
2. **Regresión:** al abrir una comida existente, el efecto que iguala raciones y comensales sobrescribe las raciones guardadas. En el efecto que reinicia el formulario al abrir, pon `setServingsTouched(!!meal)` (al editar, las raciones guardadas mandan; al crear, siguen a los comensales hasta que el usuario las toque). Y en el `onChange` del `Stepper` de raciones, marca `setServingsTouched(true)`.
3. Importa `Chip` y `ChipBar` desde `'../ui'` (en el import existente), no desde `'../ui/Chip/Chip'`.

## `MenuScreen.tsx`
4. **Al revés:** «con postre» y «N de M comen» solo se añaden cuando la comida **no** es de cocinar (donde nunca hay postre). Deben añadirse en todos los casos: construye `parts: string[]` empezando por `KIND_LABEL[kind]` si `kind !== 'cocinar'`, o por las raciones (`` `${meal.servings} raciones` ``, con «ración» en singular) si es de cocinar; después añade «Sin receta» (solo cocinar y sin `recipeId`), «con postre» (si `meal.dessertRecipeId`), «N de M comen» (si comen menos que todos) y las sugerencias. Une con `' · '`.
5. Usa `mealAttendees(meal, memberIds)` en lugar de repetir su lógica a mano, y calcula `memberIds` una sola vez fuera del bucle.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run lint 2>&1 | tail -20`.
