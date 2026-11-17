# TASK-013 (V6) · Tarjeta de comida con ilustración cuando no hay foto

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/ui/MealCard/MealCard.tsx`, `prototype/src/ui/MealCard/MealCard.css` y `prototype/src/screens/HoyScreen.tsx` (solo el bloque `<MealCard … />`, líneas ~89-95). No leas otros archivos.

Hoy, una comida sin foto muestra un degradado vacío. Debe mostrar la ilustración por tipo de plato.

## `MealCard.tsx`
El componente actual:
```tsx
export function MealCard({ title, meta, photoUrl, pending, onClick }: { title: string; meta: string; photoUrl?: string; pending?: boolean; onClick?: () => void }) {
  return (
    <button type="button" tabIndex={0} className="group meal4" onClick={onClick}>
      <div className="photo">{photoUrl && <img src={photoUrl} alt="" />}</div>
      …
```
- Añade la prop opcional `art?: { name: string; ingredients: { name: string }[] }`.
- Dentro de `.photo`: si hay `photoUrl`, la imagen; si no y hay `art`, `<RecipeArt recipe={art} size="lg" />` (importa `RecipeArt` de `'../RecipeArt/RecipeArt'`); si no hay ninguna, `<RecipeArt recipe={{ name: title, ingredients: [] }} size="lg" />`.

## `MealCard.css` (añade al final)
```css
.meal4 .photo .rart{width:100%;height:100%;aspect-ratio:auto;border-radius:inherit}
.meal4 .photo .rart svg{width:46%;height:auto}
```
Añade también `.meal4 .photo:has(.rart){background:none}`: el degradado global de `.photo` (en `styles/base.css`, no lo toques) no debe verse detrás de la ilustración.

## `HoyScreen.tsx`
En el `<MealCard … />` de la cena, añade `art={recipe}` (la variable `recipe` ya existe ahí; puede ser `undefined`, y es válido).

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run lint 2>&1 | tail -20`.
