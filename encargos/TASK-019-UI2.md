# TASK-019 (UI2) · Hojas a 320 px: título visible y números alineados

Cambia SOLO tres archivos, en los puntos indicados. No leas otros.

## 1. `prototype/src/ui/Sheet/Sheet.tsx` (líneas 7-30)
A 320 px, «Guardar comida» / «Guardar receta» empujan el título y lo cortan («Añad…»). El botón debe mostrar solo «Guardar» y conservar el nombre accesible completo.

`HeaderButton` ya admite `hidden={{ after: '...' }}`: añade texto solo para lectores de pantalla.

Dentro de `Sheet`, antes del `return`:
```ts
const [first, ...rest] = confirmLabel.split(' ')
const confirm = first === 'Guardar' && rest.length > 0 ? { label: first, hidden: { after: rest.join(' ') } } : { label: confirmLabel }
```
y cambia la línea
```tsx
{onConfirm ? <HeaderButton label={confirmLabel} onClick={onConfirm} strong /> : <span />}
```
por
```tsx
{onConfirm ? <HeaderButton label={confirm.label} hidden={confirm.hidden} onClick={onConfirm} strong /> : <span />}
```

## 2. `prototype/src/ui/Sheet/Sheet.css`
Añade al final esta línea (los campos numéricos de texto se alinean a la derecha, como los `select` de las demás filas):
```css
.frow input:is([inputmode="numeric"],[inputmode="decimal"]){text-align:right}
```

## 3. `prototype/src/screens/MealSheet.tsx` (línea ~105)
Cambia `placeholder="Por ejemplo, lentejas"` por `placeholder="Ej.: lentejas"` (a 320 px el texto largo se corta).

## Comprobar
`npm --prefix prototype run check`. Todo debe pasar (las pruebas buscan los botones por su nombre accesible, que no cambia). Resume en 4 líneas.
