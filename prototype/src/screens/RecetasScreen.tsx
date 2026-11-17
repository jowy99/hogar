import { useEffect, useState } from 'react'
import type { Recipe } from '../core/model'
import { EmptyState, GroupedSection, IconButton, LargeTitleHeader, ListRow, TextButton, HeaderButton, Chip, ChipBar, RecipeCard, Icon } from '../ui'
import { RecipeEditorSheet } from './RecipeEditorSheet'
import './RecetasScreen.css'
import { addRecipePhoto, photosOf, useStore } from '../state/store'
import { filterRecipes, FILTER_LABEL } from '../core/recipeFilter'
import type { RecipeFilter } from '../core/recipeFilter'
import { checkRecipe } from '../core/menuCheck'

function parseHash(): { view: 'list'; recipeId?: undefined } | { view: 'detail'; recipeId: string } {
  const hash = location.hash.slice(1)
  if (hash.startsWith('recetas/')) {
    const id = hash.slice('recetas/'.length)
    if (id) return { view: 'detail', recipeId: id }
  }
  return { view: 'list' }
}

export function RecetasScreen() {
  const s = useStore()
  const [hashState, setHashState] = useState(parseHash)
  const [creating, setCreating] = useState(false)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<RecipeFilter>('todas')

  useEffect(() => {
    const onHash = () => setHashState(parseHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  if (hashState.view === 'detail') {
    const recipe = s.recipes.find((r) => r.id === hashState.recipeId)
    if (!recipe) return <EmptyState text="Receta no encontrada." />
    return <RecipeDetail recipe={recipe} s={s} />
  }

  const restrictions = s.profiles.map((p) => p.restrictions).filter((r) => r.length > 0)
  const shown = filterRecipes(s.recipes, { query, filter, householdRestrictions: restrictions })

  return (
    <>
      <LargeTitleHeader title="Recetas" actions={<HeaderButton label="Añadir" hidden={{ after: 'receta' }} onClick={() => setCreating(true)} strong />} />
      <RecipeEditorSheet open={creating} onClose={() => setCreating(false)} onCreated={(id) => { location.hash = `recetas/${id}` }} />
      {s.recipes.length === 0 ? (
        <EmptyState text="Aún no hay recetas." action={<TextButton onClick={() => setCreating(true)}>Crear la primera</TextButton>} />
      ) : (
        <>
          <div className="rsearch">
            <label className="vh" htmlFor="rq">Buscar recetas</label>
            <input id="rq" type="search" placeholder="Buscar por nombre o ingrediente" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" enterKeyHint="search" />
          </div>
          <ChipBar label="Filtrar recetas">
            {(Object.keys(FILTER_LABEL) as RecipeFilter[]).map((f) => <Chip key={f} label={FILTER_LABEL[f]} selected={filter === f} onToggle={() => setFilter(f)} />)}
          </ChipBar>
          <div className="rlist">
            {shown.map((recipe) => {
              const photos = photosOf(s, recipe.id)
              const photo = photos[photos.length - 1]
              const photoUrl = photo ? s.photoUrls[photo.id] : undefined
              const hit = restrictions.flatMap((r) => checkRecipe(recipe, r)).find((f) => f.kind === 'contains')
              return <RecipeCard key={recipe.id} recipe={recipe} photoUrl={photoUrl} warning={hit ? `Contiene ${hit.restriction.toLowerCase()}` : undefined} onOpen={() => { location.hash = `recetas/${recipe.id}` }} />
            })}
          </div>
          {shown.length === 0 && <EmptyState text="Ninguna receta coincide." action={<TextButton onClick={() => { setQuery(''); setFilter('todas') }}>Quitar filtros</TextButton>} />}
        </>
      )}
    </>
  )
}

function RecipeDetail({ recipe, s }: { recipe: Recipe; s: ReturnType<typeof useStore> }) {
  const [servings, setServings] = useState(recipe.servings)
  const [editing, setEditing] = useState(false)
  useEffect(() => { setServings(recipe.servings) }, [recipe.servings])
  const photos = photosOf(s, recipe.id)

  const scaleQty = (qty: number) => Math.round((qty * servings) / recipe.servings * 10) / 10

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) await addRecipePhoto(recipe, file)
  }

  const handleBack = () => { location.hash = 'recetas' }

  return (
    <>
      <LargeTitleHeader
        title={recipe.name}
        subtitle={`${recipe.servings} raciones · ${recipe.minutes} min`}
        leading={<HeaderButton label="Recetas" hidden={{ before: 'Volver a' }} onClick={handleBack} back />}
        actions={<HeaderButton label="Editar" hidden={{ after: 'receta' }} onClick={() => setEditing(true)} strong />}
      />
      <RecipeEditorSheet open={editing} recipe={recipe} onClose={() => setEditing(false)} />

      <section>
        <h3 className="ghead">Fotos</h3>
        <div className="group">
          {photos.length > 0 && (
            <div className="gallery">
              {photos.map((a) => (
                <div key={a.id} className="photo">
                  {s.photoUrls[a.id] && <img src={s.photoUrls[a.id]} alt={`Foto de ${recipe.name}`} />}
                  {a.status === 'local' && <span role="img" aria-label="Pendiente de enviar"><Icon name="cloud" className="tiny" /></span>}
                </div>
              ))}
            </div>
          )}
          <label className="frow add-photo">
            <span><Icon name="camera" className="kic-inline" /> Añadir foto</span>
            <input type="file" accept="image/*" className="vh" tabIndex={0} onChange={handlePhoto} />
          </label>
        </div>
        {photos.some((a) => a.status === 'local') && <p className="hint">Las fotos con la nube tachada están guardadas en este dispositivo y se enviarán al conectar.</p>}
      </section>

      <div className="group servings">
        <div className="frow">
          <span>Raciones</span>
          <span className="stepper">
            <IconButton icon="minus" label="Menos raciones" onClick={() => setServings((v) => Math.max(1, v - 1))} />
            <span aria-live="polite">{servings}</span>
            <IconButton icon="plus" label="Más raciones" onClick={() => setServings((v) => v + 1)} />
          </span>
        </div>
      </div>

      <GroupedSection header="Ingredientes">
        {recipe.ingredients.map((ing, i) => (
          <ListRow
            key={i}
            title={ing.name}
            trailing={<span className="sub">{`${scaleQty(ing.qty).toLocaleString('es-ES')} ${ing.unit}`}</span>}
          />
        ))}
      </GroupedSection>

      <GroupedSection header="Pasos">
        <ol className="steps">
          {recipe.steps.map((step, i) => <li key={i}>{step}</li>)}
        </ol>
      </GroupedSection>
    </>
  )
}

