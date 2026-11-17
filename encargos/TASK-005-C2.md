# TASK-005 (C2) · Comidas completas en la hoja de comida y en Menú

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/screens/MealSheet.tsx` y `prototype/src/screens/MenuScreen.tsx`. No leas otros archivos.

## Lo que ya existe
```ts
// '../core/mealParts': mealKind(meal), mealAttendees(meal, memberIds), cookedRecipeIds(meal), KIND_LABEL = { cocinar: 'Cocinar', sobras: 'Sobras', fuera: 'Comer fuera' }
// Meal tiene ahora (opcionales): kind?: 'cocinar' | 'sobras' | 'fuera'; dessertRecipeId?: string; attendees?: string[]
// '../ui': SegmentedControl({ options, value, onChange, label }), Stepper({ value, min?, max?, onChange, label }), Chip({ label, selected, onToggle }) y ChipBar({ label, children })
// estado: s.members: { id; name }[], s.recipes
```

## `MealSheet.tsx`
1. Estados nuevos: `kind` (`'cocinar' | 'sobras' | 'fuera'`, inicial `meal ? mealKind(meal) : 'cocinar'`), `dessertId` (string, `''` = sin postre; inicial `meal?.dessertRecipeId ?? ''`), `attendees` (`string[]`; inicial `meal ? mealAttendees(meal, ids) : ids`, donde `ids = s.members.map((m) => m.id)`). Inicialízalos en el `useEffect` que ya reinicia el formulario al abrir.
2. **Primero en la hoja**, antes del grupo actual: `<SegmentedControl label="Qué se hace" value={kind} onChange={setKind} options={[{ value: 'cocinar', label: 'Cocinar' }, { value: 'sobras', label: 'Sobras' }, { value: 'fuera', label: 'Comer fuera' }]} />`.
3. Si `kind !== 'cocinar'`: oculta los campos «Receta» y «Qué se come»; el título de la comida será `KIND_LABEL[kind]` salvo que el usuario escriba algo en un campo «Nota» opcional (`FormRow label="Nota"`, reutiliza el estado `note`).
4. Si `kind === 'cocinar'`: añade debajo de «Receta» un `FormRow label="Postre"` con un `<select>`: opción `''` «Sin postre» y las recetas.
5. **Comensales**: debajo del grupo, `<h4 className="ghead">Quién come</h4>` y `<ChipBar label="Quién come">` con un `Chip` por miembro (`selected` si está en `attendees`; `onToggle` lo añade o quita). Si queda vacío al guardar → error «Elige al menos una persona.». Reemplaza el stepper de raciones actual por `<Stepper value={servings} min={1} max={20} onChange={setServings} label="Raciones" />` dentro del `div.frow`, y cuando cambie `attendees`, si el usuario no ha tocado las raciones, pon `servings = attendees.length` (estado `servingsTouched`).
6. **Guardar**: `data` incluye `kind`, `dessertRecipeId: kind === 'cocinar' && dessertId ? dessertId : undefined`, `attendees` (si son todos los miembros, guarda `undefined` para no fijar la lista), y `recipeId` solo si `kind === 'cocinar'`. La validación «Elige una receta o escribe qué se come» solo aplica a `cocinar`.

## `MenuScreen.tsx`
7. En `checkWeek`, cambia `diners: () => s.members.map((m) => m.id)` por `diners: (meal) => mealAttendees(meal, s.members.map((m) => m.id))`. Las comidas de sobras o fuera no deben dar avisos: filtra `meals: s.meals.filter((m) => mealKind(m) === 'cocinar')`.
8. En el subtítulo de cada comida, si `mealKind(meal) !== 'cocinar'`, empieza por `KIND_LABEL[kind]`; si tiene postre, añade ` · con postre`; si `attendees` está definido y es menor que el total, añade `` ` · ${n} de ${total} comen` ``.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run lint 2>&1 | tail -20`.
