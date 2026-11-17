# TASK-013 (S1) · Modo súper: compra agrupada por pasillo (REQ-20)

Actúas como **agente de frontend**. Crea SOLO `prototype/src/core/aisles.ts` y `prototype/src/core/aisles.test.ts`. Lógica pura, sin React. No leas otros archivos.

**Si una prueba falla, corrige el código: nunca cambies la aserción.**

```ts
export type Aisle = 'fruta' | 'frescos' | 'despensa' | 'congelados' | 'bebidas' | 'limpieza' | 'otros'
export const AISLE_LABEL: Record<Aisle, string>   // 'Frutas y verduras', 'Frescos', 'Despensa', 'Congelados', 'Bebidas', 'Limpieza y hogar', 'Otros'
export const AISLE_ORDER: Aisle[]                 // el orden de la lista anterior (recorrido típico de un súper)
export function aisleOf(name: string): Aisle
export function groupByAisle<T extends { name: string; purchased: boolean }>(items: T[]): { aisle: Aisle; label: string; items: T[] }[]
```

## `aisleOf`
Normaliza (minúsculas, sin tildes) y busca por **inicio de palabra** (como en `\b` + palabra), en este orden:
- `limpieza`: detergente, lavavajillas, lejia, suavizante, fregasuelos, estropajo, bayeta, papel higienico, servilleta, bolsa de basura, jabon
- `congelados`: congelad, helado, guisantes congelados
- `bebidas`: agua, zumo, refresco, cerveza, vino, leche de avena, cafe, te
- `fruta`: tomate, lechuga, cebolla, ajo, patata, zanahoria, pimiento, pepino, calabacin, berenjena, calabaza, manzana, platano, naranja, limon, fresa, uva, pera, espinaca, brocoli, puerro, perejil
- `frescos`: leche, yogur, queso, mantequilla, nata, huevo, pollo, ternera, cerdo, carne, pescado, merluza, salmon, jamon, pan
- `despensa`: arroz, pasta, harina, aceite, vinagre, sal, azucar, lenteja, garbanzo, alubia, atun, tomate frito, especias, caldo, galleta, cereal
- si nada casa → `otros`.

Ojo al orden: «Leche de avena» es bebida (va antes que frescos); «Tomate frito» debe ir a **despensa**, no a fruta: comprueba antes las palabras de **varias palabras** de todas las categorías y después las de una palabra.

## `groupByAisle`
Agrupa en el orden de `AISLE_ORDER`, sin grupos vacíos. Dentro de cada grupo, primero los no comprados y después los comprados; dentro de eso, conserva el orden de entrada (orden estable). No mutes la entrada.

## Pruebas
«Detergente lavavajillas» → limpieza; «Leche» → frescos; «Leche de avena» → bebidas; «Tomate frito» → despensa; «Tomates» → fruta; «Pan» → frescos; «Panceta»… → `otros` (no casa con «pan»); «Café molido» → bebidas; «Pilas» → otros. `groupByAisle` con [Leche (comprada), Detergente, Tomates, Yogur] → Frutas y verduras [Tomates], Frescos [Yogur, Leche], Limpieza y hogar [Detergente]. La entrada no cambia.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20`; `npm --prefix prototype test -- src/core/aisles.test.ts 2>&1 | tail -30`. Repite hasta que pasen.
