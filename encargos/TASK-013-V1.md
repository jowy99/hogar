# TASK-013 (V1) · Tipo de plato para la ilustración sin foto

Actúas como **agente de frontend**. Crea SOLO `prototype/src/core/dishKind.ts` y `prototype/src/core/dishKind.test.ts`. Lógica pura, sin React. No leas otros archivos.

**Si una prueba falla, corrige el código: nunca cambies la aserción.**

```ts
export type DishKind = 'sopa' | 'ensalada' | 'arroz' | 'pasta' | 'legumbres' | 'huevo' | 'carne' | 'pescado' | 'verdura' | 'postre' | 'otro'
export const DISH_LABEL: Record<DishKind, string>   // 'Sopa', 'Ensalada', 'Arroz', 'Pasta', 'Legumbres', 'Huevo', 'Carne', 'Pescado', 'Verdura', 'Postre', 'Plato'
export function dishKind(recipe: { name: string; ingredients: { name: string }[] }): DishKind
```
Compara sin mayúsculas ni tildes (`normalize('NFD').replace(/[̀-ͯ]/g, '')`), por **inicio de palabra** (`\b` + palabra).

1. Primero mira **solo el nombre**, en este orden, y devuelve el primero que case:
   - postre: tarta, flan, natillas, bizcocho, helado, mousse, arroz con leche, galleta, brownie, compota
   - sopa: sopa, crema, caldo, gazpacho, salmorejo, pure
   - ensalada: ensalada
   - arroz: arroz, paella, risotto
   - pasta: pasta, espagueti, macarron, lasana, fideo, fideua, tallarin
   - legumbres: lenteja, garbanzo, alubia, judion, fabada, cocido
   - huevo: tortilla, huevo, revuelto
   - pescado: merluza, bacalao, salmon, atun, sardina, dorada, lubina, gamba, calamar
   - carne: pollo, ternera, cerdo, cordero, lomo, filete, albondiga, hamburguesa, solomillo
   - verdura: verdura, pisto, menestra, berenjena, calabacin, alcachofa, coliflor, brocoli, espinaca
2. Si el nombre no casa, repite el mismo orden **sin postre** con los nombres de los ingredientes, y gana la categoría con **más ingredientes** que casen; en empate, la que va antes en el orden.
3. Si nada casa → `'otro'`.

Ojo: «Arroz con leche» es postre (va antes que arroz). «Crema de calabaza» es sopa.

## Pruebas
«Gazpacho andaluz» → sopa; «Tortilla de patatas» → huevo; «Paella valenciana» → arroz; «Arroz con leche» → postre; «Ensalada templada de legumbres» → ensalada; «Lasaña» → pasta; «Cena rápida» con ingredientes [Pechuga de pollo, Ternera picada, Arroz] → carne (2 frente a 1); «Plato sorpresa» sin ingredientes que casen → otro; «PURÉ DE PATATA» → sopa; `DISH_LABEL.otro === 'Plato'`.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): tipos con `npm --prefix prototype run build 2>&1 | tail -20`; pruebas con `npm --prefix prototype test -- src/core/dishKind.test.ts 2>&1 | tail -30`. Repite hasta que pasen.
