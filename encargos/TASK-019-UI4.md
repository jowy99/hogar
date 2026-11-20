# TASK-019 (UI4) · Semana: comida antes que cena y receta de su fecha

Cambia SOLO `prototype/src/screens/HoyScreen.tsx`, líneas 146 y 155. No leas otros archivos.

1. Línea 146, hoy:
   `const meals = s.meals.filter((m) => m.date === d)`
   Debe ordenar la comida antes que la cena:
   `const meals = s.meals.filter((m) => m.date === d).sort((a, b) => (a.slot === b.slot ? 0 : a.slot === 'comida' ? -1 : 1))`

2. Línea 155: en el `onClick`, el hash pasa a llevar la fecha de la comida (así se abre la versión de la receta de ese día):
   `location.hash = \`recetas/${m.recipeId}\`` → `location.hash = \`recetas/${m.recipeId}@${m.date}\``

No cambies nada más. Comprueba con `npm --prefix prototype run check`. Resume en 3 líneas.
