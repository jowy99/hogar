import { useEffect, useState } from 'react'
import type { Recipe } from '../core/model'
import { EmptyState, GroupedSection, IconButton, LargeTitleHeader, ListRow, TextButton } from '../ui'
import { RecipeEditorSheet } from './RecipeEditorSheet'
import { Icon } from '../ui'
import './RecetasScreen.css'
import { addRecipePhoto, photosOf, useStore } from '../state/store'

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

  return (
    <>
      <LargeTitleHeader title="Recetas" actions={<IconButton icon="plus" label="Nueva receta" onClick={() => setCreating(true)} />} />
      <RecipeEditorSheet open={creating} onClose={() => setCreating(false)} onCreated={(id) => { location.hash = `recetas/${id}` }} />
      {s.recipes.length === 0 ? (
        <EmptyState text="Aún no hay recetas." action={<TextButton onClick={() => setCreating(true)}>Crear la primera</TextButton>} />
      ) : (
        s.recipes.map((recipe) => {
          const photos = photosOf(s, recipe.id)
          const photo = photos[photos.length - 1]
          const photoUrl = photo ? s.photoUrls[photo.id] : undefined
          return (
            <ListRow
              key={recipe.id}
              title={recipe.name}
              subtitle={`${recipe.servings} raciones · ${recipe.minutes} min`}
              link
              onClick={() => { location.hash = `recetas/${recipe.id}` }}
              leading={
                photoUrl
                  ? <span className="photo" style={{ width: 44, height: 44, borderRadius: 8, overflow: 'hidden' }}><img src={photoUrl} alt={recipe.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></span>
                  : <span className="kic"><Icon name="book" /></span>
              }
            />
          )
        })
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
        actions={<>
          <IconButton icon="pencil" label="Editar receta" onClick={() => setEditing(true)} />
          <IconButton icon="close" label="Volver a Recetas" onClick={handleBack} />
        </>}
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

