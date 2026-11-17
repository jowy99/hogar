# TASK-013 (A1) · Menú automático sin IA (REQ-19, AC-19)

Actúas como **agente de frontend**. Crea SOLO dos archivos nuevos: `prototype/src/core/autoMenu.ts` y `prototype/src/core/autoMenu.test.ts`. Lógica pura: sin React, sin DOM, sin IndexedDB y **sin `Math.random`** (el resultado debe ser determinista). No leas otros archivos.

**Si una prueba falla, corrige el código: nunca cambies la aserción para que pase.**

## Lo que ya existe (impórtalo)
```ts
// from './model'
Recipe = { id; name; servings; minutes; ingredients: { name; qty; unit }[]; steps; photoIds; version }
Meal = { id; date: 'YYYY-MM-DD'; slot: 'comida' | 'cena'; recipeId?: string; title; servings; version }
MemberProfile = { accountId; restrictions: DietaryRestriction[]; tastes: { label; sentiment: 'likes' | 'dislikes'; confirmed: boolean }[]; ... }
// from './menuCheck'
isRecipeAllowed(recipe: Recipe, restrictionsOfAll: DietaryRestriction[][]): boolean
normalize(s: string): string
```

## `export function proposeWeek(input: AutoMenuInput): AutoMenuResult`
```ts
export interface AutoMenuInput {
  weekDates: string[]              // 7 fechas
  slots: ('comida' | 'cena')[]     // franjas a rellenar, p. ej. ['comida','cena']
  meals: Meal[]                    // comidas ya existentes de la semana: NO se tocan (son «fijadas»)
  recipes: Recipe[]
  profiles: MemberProfile[]
  diners: string[]                 // accountIds que comen
  servings: number                 // raciones por comida
  allowRepeat?: string[]           // recipeIds que pueden repetirse en la semana
  history?: string[]               // recipeIds usados las semanas anteriores, el más reciente al final
}
export interface AutoMenuProposal { date: string; slot: 'comida' | 'cena'; recipeId: string; title: string; servings: number; reason: string }
export interface AutoMenuGap { date: string; slot: 'comida' | 'cena'; reason: string }
export interface AutoMenuResult { proposals: AutoMenuProposal[]; gaps: AutoMenuGap[] }
```
1. **Huecos**: cada combinación fecha × franja (en orden de fecha y luego en el orden de `slots`) que no tenga ya una comida en `meals`.
2. **Recetas permitidas**: `isRecipeAllowed(r, restricciones de los diners con perfil)`. Si ninguna lo es → todos los huecos a `gaps` con `'Ninguna receta del recetario evita las restricciones de los comensales'`.
3. **Puntuación** de una receta (más alta = mejor), por cada diner con perfil y cada gusto **confirmado**: si `normalize(receta.name)` o el nombre de algún ingrediente contiene `normalize(gusto.label)` → +2 si `likes`, −3 si `dislikes`. Además −1 por cada vez que aparece en `history` (penaliza lo reciente).
4. **Para cada hueco**, en orden, elige entre las permitidas que **no se hayan usado ya esta semana** (cuenta las de `meals` y las propuestas anteriores), salvo las de `allowRepeat`. Desempate: mayor puntuación → menos minutos si el hueco es `comida` de lunes a viernes, y si no, sin preferencia → `name` alfabético → `id`.
5. Si no queda ninguna sin repetir → `gaps` con `'No quedan recetas sin repetir esta semana'`.
6. **Motivo** de la propuesta:
   - si algún gusto `likes` confirmado sumó → `` `Le gusta a ${n} persona(s)` `` usando el número de diners con un gusto que sumó;
   - si no, si `history` no la contiene → `'No se ha usado recientemente'`;
   - si no → `'Disponible en el recetario'`.
   `title` = `recipe.name`; `servings` = `input.servings`.

## Pruebas (vitest), datos ficticios
Recetas: Lentejas (40 min), Ensalada de nueces (10 min, ingrediente «Nueces»), Tortilla (30 min), Crema de calabaza (25 min), Pasta al pesto (20 min). Nora alérgica a «Frutos secos»; Ana con gusto confirmado `likes` «calabaza» y no confirmado `likes` «pasta».
- La ensalada de nueces nunca aparece si Nora está en `diners`; aparece si no está.
- Una comida existente el martes en `comida` no se toca y su hueco no se rellena.
- La crema de calabaza sale primero (gusto confirmado) y su motivo es «Le gusta a 1 persona(s)»; el gusto no confirmado de pasta no suma.
- Con 4 recetas permitidas y 6 huecos → 4 propuestas sin repetir y 2 `gaps` con su motivo; con `allowRepeat` de la tortilla → 6 propuestas.
- Lunes `comida` con dos recetas empatadas → gana la de menos minutos.
- `history` con Lentejas → las lentejas salen después que otra empatada.
- Determinista: misma entrada con `recipes` en otro orden → mismo resultado.
- Sin recetas permitidas → todo en `gaps` con el motivo indicado.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): tipos con `npm --prefix prototype run build 2>&1 | tail -20`; pruebas con `npm --prefix prototype test -- src/core/autoMenu.test.ts 2>&1 | tail -30`. Repite hasta que pasen.
