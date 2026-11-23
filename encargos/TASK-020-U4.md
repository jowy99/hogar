# TASK-020 (U4) · Hoy: comida, cena y avance de mañana

DOS archivos: `prototype/src/screens/HoyScreen.tsx` (lee solo la función `Today`) y `prototype/src/screens/HoyScreen.css`.

1. En `HoyScreen.tsx`, fuera de `Today`, añade:
```tsx
/** Una comida del día, o un acceso al menú si ese hueco está libre. */
function TodayMeal({ s, slot }: { s: AppState; slot: 'comida' | 'cena' }) {
  const label = slot === 'comida' ? 'Comida' : 'Cena'
  const meal = s.meals.find((m) => m.date === TODAY && m.slot === slot)
  const recipe = meal?.recipeId ? s.recipes.find((r) => r.id === meal.recipeId) : undefined
  const photos = recipe ? photosOf(s, recipe.id) : []
  const photo = photos[photos.length - 1]
  return (
    <section className="gsec" style={areaStyle('menu')} aria-labelledby={`h-${slot}`}>
      <h3 className="ghead" id={`h-${slot}`}>{label}</h3>
      {meal ? (
        <MealCard
          title={meal.title}
          meta={[`${meal.servings} raciones`, recipe && `${recipe.minutes} min`].filter(Boolean).join(' · ')}
          photoUrl={photo && s.photoUrls[photo.id]}
          art={recipe}
          pending={photo?.status === 'local'}
          onClick={() => { if (recipe) openRecipe(recipe.id, 'hoy') }}
        />
      ) : (
        <div className="group"><ListRow title={<span className="accent-text">Planificar {label.toLowerCase()}</span>} link onClick={() => { location.hash = 'menu' }} /></div>
      )}
    </section>
  )
}

/** Avance de mañana: solo aparece si hay algo. */
function Tomorrow({ s }: { s: AppState }) {
  const d = addDays(TODAY, 1)
  const meals = s.meals.filter((m) => m.date === d).sort((a, b) => (a.slot === b.slot ? 0 : a.slot === 'comida' ? -1 : 1))
  const events = visibleEvents(s).filter((e) => e.date === d).sort((a, b) => a.start.localeCompare(b.start))
  const tasks = s.tasks.filter((t) => t.date === d && !t.done).sort(byTime)
  if (meals.length + events.length + tasks.length === 0) return null
  return (
    <div className="t-next">
      <GroupedSection header={`Mañana, ${dayLabel(d).toLowerCase()}`} area="hoy">
        {events.map((e) => <ListRow key={e.id} title={e.title} subtitle={`${e.start} – ${e.end}`} leading={<span className="evbar" aria-hidden="true" />} />)}
        {meals.map((m) => <ListRow key={m.id} title={m.title} subtitle={m.slot === 'cena' ? 'Cena' : 'Comida'} leading={<span className="kic"><Icon name="fork" /></span>} link={!!m.recipeId} onClick={m.recipeId ? () => openRecipe(m.recipeId!, 'hoy', m.date) : undefined} />)}
        {tasks.slice(0, 4).map((t) => <TaskRow key={t.id} task={t} s={s} />)}
        {tasks.length > 4 && <ListRow title={<span className="accent-text">Ver {tasks.length - 4} tareas más</span>} link onClick={() => { location.hash = 'tareas' }} />}
      </GroupedSection>
    </div>
  )
}
```
   Si `openRecipe` aún no está importado, impórtalo de `../state/recipeOrigin`. Si `area="hoy"` no es un valor admitido por `GroupedSection`, omite `area`.
2. En `Today`: borra las variables `dinner`, `recipe`, `photos` y `photo`, y sustituye toda la sección `<section className="gsec t-cena" …>…</section>` por:
```tsx
      <div className="t-cena"><TodayMeal s={s} slot="comida" /><TodayMeal s={s} slot="cena" /></div>
```
   Justo antes de `<EventSheet`, añade `<Tomorrow s={s} />`.
3. En `HoyScreen.css` cambia solo las áreas y añade `.t-next`:
   - base: `grid-template-areas:"cena" "main" "compra" "next"`
   - `min-width:900px`: `grid-template-areas:"main cena" "main compra" "main next"` y añade `grid-template-rows:auto auto 1fr`
   - `min-width:1280px`: `grid-template-areas:"main cena compra" "main next next"` y añade `grid-template-rows:auto 1fr`
   - añade `.t-next{grid-area:next;min-width:0}`

Comprueba con `npm --prefix prototype run check`. No cambies ninguna prueba. Resume en 4 líneas.
