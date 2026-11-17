# TASK-008 (M2) · Avisos de alérgenos y repeticiones en la pantalla Menú (REQ-12, AC-12)

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/screens/MenuScreen.tsx`. No leas otros archivos.

**Prohibido** escribir afirmaciones médicas («seguro», «apto», «sin riesgo»).

## Lo que ya existe
```ts
// '../core/menuCheck'
checkWeek({ meals, recipes, profiles, diners: (meal) => string[], allowRepeat?: string[] }): MenuIssue[]
// MenuIssue = { kind: 'allergen' | 'review' | 'repeat'; mealId: string; accountId?: string; finding?: { restriction: string; ingredient: string; message: string }; recipeId?: string; firstMealId?: string; message?: string }
// '../ui': Banner({ tone?: 'info' | 'warn', children, actions? })
// estado: s.meals, s.recipes, s.profiles, s.members: { id; name }[]
```

## Cambios
1. Calcula una vez por render:
```ts
const issues = checkWeek({ meals: s.meals, recipes: s.recipes, profiles: s.profiles, diners: () => s.members.map((m) => m.id) })
const byMeal = new Map<string, MenuIssue[]>()   // agrupa issues por mealId
const nameOf = (id?: string) => s.members.find((m) => m.id === id)?.name ?? 'alguien'
```
(Importa `type MenuIssue`. Por ahora comen todos los miembros; los comensales por comida llegarán después.)
2. **Texto de cada aviso** (función `issueText(i: MenuIssue): string`):
   - `allergen` → `` `Contiene ${i.finding.ingredient.toLowerCase()} · ${nameOf(i.accountId)} (${i.finding.restriction.toLowerCase()})` ``
   - `review` → `` `Revisar ${i.finding.ingredient.toLowerCase()} · ${nameOf(i.accountId)}` ``
   - `repeat` → `i.message`
3. **Banner arriba** (debajo de `LargeTitleHeader`), solo si hay avisos: `<Banner tone="warn">` con el texto `` `${n} ${n === 1 ? 'aviso' : 'avisos'} en el menú de esta semana: revisa las comidas marcadas.` ``. Si solo hay `review`, usa `tone="info"`.
4. **En cada comida con avisos**, el `subtitle` del `ListRow` pasa a ser un fragmento:
```tsx
<>
  {textoActual}
  {mealIssues.map((i, k) => <span key={k} className={i.kind === 'allergen' ? 'issue issue-strong' : 'issue'}>{issueText(i)}</span>)}
</>
```
   donde `textoActual` es el subtítulo que ya calcula hoy (raciones, «Sin receta», sugerencias).
5. Los estilos van en un archivo nuevo `prototype/src/screens/MenuScreen.css` (créalo e impórtalo con `import './MenuScreen.css'`):
```css
.issue{display:block;margin-top:2px;font-size:14px;color:var(--warn)}
.issue::before{content:"⚠ ";speak:never}
.issue-strong{font-weight:600}
```

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run lint 2>&1 | tail -20`.
