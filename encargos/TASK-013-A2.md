# TASK-013 (A2) · Hoja «Proponer semana» en Menú (REQ-19, AC-19)

Actúas como **agente de frontend**. Crea `prototype/src/screens/AutoMenuSheet.tsx` y haz **un cambio pequeño** en `prototype/src/screens/MenuScreen.tsx` (punto 3). No leas otros archivos salvo las líneas 1-25 de `MenuScreen.tsx`.

## Lo que ya existe
```ts
// '../core/autoMenu'
proposeWeek({ weekDates, slots, meals, recipes, profiles, diners, servings, allowRepeat?, history? }): { proposals: { date; slot: 'comida' | 'cena'; recipeId; title; servings; reason }[]; gaps: { date; slot; reason }[] }
// '../state/store'
useStore(): { meals, recipes, profiles, members: { id; name }[], ... }
addMeal(input: { date: string; slot: 'comida' | 'cena'; recipeId?: string; title: string; servings: number }): Promise<void>
// '../state/dates': WEEK (7 fechas), TODAY ('2026-11-11'), dayLabel(date)
// '../ui': Sheet({ open, title, onCancel, onConfirm?, confirmLabel?, children }), GroupedSection({ header, children }), ListRow({ title, subtitle?, checked?, onCheck? })
```

## `AutoMenuSheet.tsx`
`export function AutoMenuSheet({ open, onClose }: { open: boolean; onClose: () => void })`
- `useMemo` con `[open, s]`: si `open`, `proposeWeek({ weekDates: WEEK.filter((d) => d >= TODAY), slots: ['comida', 'cena'], meals: s.meals, recipes: s.recipes, profiles: s.profiles, diners: s.members.map((m) => m.id), servings: s.members.length })`.
- Estado `selected: Set<string>` con la clave `` `${date}|${slot}` ``; al abrir, todas seleccionadas (usa un `useEffect` sobre `[result]`).
- `<Sheet open={open} title="Proponer semana" onCancel={onClose} onConfirm={aplicar} confirmLabel={n > 0 ? `Añadir ${n}` : 'Cerrar'}>` donde `n` = seleccionadas.
- Texto inicial `<p className="hint">Sale de tu recetario, en este dispositivo y sin gastar cupo: evita alérgenos de la casa y no repite platos. No cambia las comidas que ya tienes.</p>`
- Una `GroupedSection` por día (cabecera `dayLabel(date)`) con un `ListRow` por propuesta: `title` = `` `${slot === 'comida' ? 'Comida' : 'Cena'} · ${title}` ``, `subtitle` = `reason`, `checked` = está en `selected`, `onCheck` alterna su clave.
- Si hay huecos: `GroupedSection header="Sin propuesta"` con `ListRow title={`${dayLabel(date)} · ${slot === 'comida' ? 'Comida' : 'Cena'}`} subtitle={reason}`.
- Si no hay propuestas ni huecos: `<p className="hint">La semana ya está completa.</p>`.
- `aplicar`: si `n === 0`, `onClose()`. Si no, con `busy` (y `try/finally`), `await addMeal({ date, slot, recipeId, title, servings })` para cada seleccionada, en orden, y `onClose()`. Si falla, muestra `<p className="hint form-error" role="alert">No se ha podido añadir. Inténtalo de nuevo.</p>`.
- Pinta siempre `<Sheet>` aunque esté cerrada (no devuelvas `null`).

## Cambio en `MenuScreen.tsx`
Estado `const [proposing, setProposing] = useState(false)`. En `LargeTitleHeader` añade la prop `actions={<HeaderButton label="Proponer" hidden={{ after: 'semana' }} onClick={() => setProposing(true)} strong />}` (importa `HeaderButton` de `'../ui'` en el import existente). Al final, junto a las otras hojas: `<AutoMenuSheet open={proposing} onClose={() => setProposing(false)} />`.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run lint 2>&1 | tail -20`.
