# TASK-014 (F1) · Correcciones confirmadas de los repasos automáticos

Actúas como **agente de frontend**. Modifica SOLO los archivos de cada punto y lee **solo** las líneas indicadas. **Si una prueba falla, corrige el código: nunca cambies la aserción.**

## 1. `prototype/src/core/operations.ts` (líneas 150-160) y `operations.test.ts` (añade al final)
`checkReuse` compara `existing !== operation.payload` **por referencia**. Al reintentar una operación guardada en IndexedDB, el payload llega como un objeto nuevo con el mismo contenido y se rechaza como `INVALID_OPERATION_REUSE`: en modo demo se perdería el cambio tras un fallo de red.
- Compara por valor con una huella estable: añade `function stableStringify(v: unknown): string` que serialice con las claves de los objetos ordenadas (recursivo; arrays en su orden) y usa `stableStringify(existing) !== stableStringify(operation.payload)`.
- Pruebas: mismo `operationId` con un payload **igual en contenido pero otro objeto** (y claves en otro orden) → `null`; con contenido distinto → `INVALID_OPERATION_REUSE`.

## 2. `prototype/src/core/autoMenu.ts` (líneas 150-170) y `autoMenu.test.ts` (añade al final)
`usedCount` cuenta las recetas de **todas** las comidas recibidas, también de otras semanas, y las excluye. Cuenta solo las comidas cuya `date` esté en `weekDates`. Prueba: una comida de la semana anterior con la receta A no impide proponer A esta semana.

## 3. `prototype/src/core/fixtures.ts`
Dos comidas (líneas ~219 y ~238) usan `legacyToUuid('recipe-ensalada')`, pero esa receta no existe en `recipes`. Añade al final del array `recipes` (antes de su `];`, línea ~323; lee solo las líneas 244-272 como ejemplo de formato) esta receta:
```ts
  {
    id: legacyToUuid('recipe-ensalada'),
    name: 'Ensalada templada de legumbres',
    servings: 3,
    minutes: 35,
    ingredients: [
      { name: 'garbanzos cocidos', qty: 400, unit: 'g' },
      { name: 'lentejas cocidas', qty: 250, unit: 'g' },
      { name: 'pimiento rojo', qty: 1, unit: 'unidad' },
      { name: 'cebolla morada', qty: 1, unit: 'unidad' },
      { name: 'caldo de pollo', qty: 100, unit: 'ml' },
      { name: 'aceite de oliva', qty: 3, unit: 'cucharadas' },
      { name: 'comino', qty: 1, unit: 'pizca' },
    ],
    steps: [
      'Escurrir y enjuagar las legumbres.',
      'Pochar la cebolla y el pimiento en una sartén con el aceite durante 10 minutos.',
      'Añadir las legumbres, el comino y el caldo; calentar 5 minutos.',
      'Servir templada.',
    ],
    photoIds: [],
    version: 1,
  },
```
Si alguna prueba existente cuenta recetas de los fixtures y deja de cuadrar por esta receta nueva, **no la cambies**: dilo en tu respuesta.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype test 2>&1 | tail -30`.
