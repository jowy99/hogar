import { useEffect, useState } from 'react'
import type { Recipe } from '../core/model'
import { shoppingImpact, describeImpact, type ImpactLine } from '../core/shoppingImpact'
import { TODAY } from '../state/dates'
import { EmptyState, GroupedSection, LargeTitleHeader, ListRow, TextButton, HeaderButton, Chip, ChipBar, RecipeCard, Icon, RecipeArt, Stepper, SegmentedControl, BottomActions, Banner } from '../ui'
import { recipeAt } from '../core/recipeRevisions'
import { dayLabel } from '../state/dates'
import { CookMode } from './CookMode'
import { dishKind, DISH_LABEL } from '../core/dishKind'
import { RecipeEditorSheet } from './RecipeEditorSheet'
import './RecetasScreen.css'
import { addRecipePhoto, photosOf, useStore } from '../state/store'
import { filterRecipes, FILTER_LABEL } from '../core/recipeFilter'
import type { RecipeFilter } from '../core/recipeFilter'
import { checkRecipe } from '../core/menuCheck'
import { openRecipe, recipeOrigin, ORIGIN_LABEL } from '../state/recipeOrigin'

function parseHash(): { view: 'list'; recipeId?: undefined; date?: undefined } | { view: 'detail'; recipeId: string; date?: string } {
  const hash = location.hash.slice(1)
  if (hash.startsWith('recetas/')) {
    const parts = hash.slice('recetas/'.length).split('@')
    const id = parts[0]
    const date = parts[1] || undefined
    if (id) return { view: 'detail', recipeId: id, date }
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
    const shown = hashState.date ? recipeAt(recipe, hashState.date) : recipe
    return <RecipeDetail key={`${recipe.id}@${shown === recipe ? '' : shown.version}`} recipe={shown} s={s} oldDate={shown !== recipe ? hashState.date : undefined} />
  }

  const restrictions = s.profiles.map((p) => p.restrictions).filter((r) => r.length > 0)
  const shown = filterRecipes(s.recipes, { query, filter, householdRestrictions: restrictions })

  return (
    <>
      <LargeTitleHeader title="Recetas" actions={<HeaderButton label="Añadir" hidden={{ after: 'receta' }} onClick={() => setCreating(true)} strong />} />
      <div className="mr-switch"><SegmentedControl label="Menú o recetas" value="recetas" onChange={(v) => { if (v === 'menu') location.hash = 'menu' }} options={[{ value: 'menu', label: 'Semana' }, { value: 'recetas', label: 'Recetas' }]} /></div>
      <RecipeEditorSheet open={creating} onClose={() => setCreating(false)} onCreated={(id) => openRecipe(id, 'recetas')} />
      {s.recipes.length === 0 ? (
        <EmptyState text="Aún no hay recetas." action={<TextButton onClick={() => setCreating(true)}>Crear la primera</TextButton>} />
      ) : (
        <>
          <div className="rsearch">
            <label className="vh" htmlFor="rq">Buscar recetas</label>
            <Icon name="search" className="rsearch-ic" />
            <input id="rq" type="search" placeholder="Buscar por nombre o ingrediente" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" enterKeyHint="search" />
          </div>
          <div className="rfilters">
            <ChipBar label="Filtrar recetas">
              {(Object.keys(FILTER_LABEL) as RecipeFilter[]).map((f) => <Chip key={f} label={FILTER_LABEL[f]} selected={filter === f} onToggle={() => setFilter(f)} />)}
            </ChipBar>
          </div>
          <div className="group radd"><button type="button" tabIndex={0} className="ask-add" onClick={() => setCreating(true)}><i aria-hidden="true"><Icon name="plus" /></i>Añadir receta</button></div>
          <div className="rlist">
            {shown.map((recipe) => {
              const photos = photosOf(s, recipe.id)
              const photo = photos[photos.length - 1]
              const photoUrl = photo ? s.photoUrls[photo.id] : undefined
              const hit = restrictions.flatMap((r) => checkRecipe(recipe, r)).find((f) => f.kind === 'contains')
              return <RecipeCard key={recipe.id} recipe={recipe} photoUrl={photoUrl} warning={hit ? `Contiene ${hit.restriction.toLowerCase()}` : undefined} onOpen={() => openRecipe(recipe.id, 'recetas')} />
            })}
          </div>
          {shown.length === 0 && <EmptyState text="Ninguna receta coincide." action={<TextButton onClick={() => { setQuery(''); setFilter('todas') }}>Quitar filtros</TextButton>} />}
        </>
      )}
    </>
  )
}

function RecipeDetail({ recipe, s, oldDate }: { recipe: Recipe; s: ReturnType<typeof useStore>; oldDate?: string }) {
  const hasSteps = recipe.steps.length > 0
  const [servings, setServings] = useState(recipe.servings)
  const [editing, setEditing] = useState(false)
  const [impact, setImpact] = useState<ImpactLine[]>([])
  const [tab, setTab] = useState<'ing' | 'pasos'>('ing')
  const [checked, setChecked] = useState<Set<number>>(new Set())
  const [cooking, setCooking] = useState(false)
  const origin = recipeOrigin()
  useEffect(() => { setServings(recipe.servings) }, [recipe.servings])
  const photos = photosOf(s, recipe.id)

  const scaleQty = (qty: number) => Math.round((qty * servings) / recipe.servings * 10) / 10

  const toggleCheck = (i: number) => {
    setChecked((prev) => {
      const next = new Set(prev)
      next.has(i) ? next.delete(i) : next.add(i)
      return next
    })
  }

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) await addRecipePhoto(recipe, file)
  }

  const handleBack = () => { location.hash = origin }

  const lastPhoto = photos[photos.length - 1]
  const lastPhotoUrl = lastPhoto ? s.photoUrls[lastPhoto.id] : undefined
  const nChecked = checked.size
  const totalIngs = recipe.ingredients.length

  return (
    <>
      <RecipeEditorSheet open={editing} recipe={recipe} onClose={() => setEditing(false)} onSaved={(before, after) => setImpact(shoppingImpact(s.meals, before, after, TODAY))} />

      {impact.length > 0 && (
        <Banner tone="info" actions={<><TextButton onClick={() => { location.hash = 'compra' }}>Ver la compra</TextButton><TextButton onClick={() => setImpact([])}>Entendido</TextButton></>}>
          <strong>La compra de las próximas comidas cambia</strong>
          <ul className="rimpact">{impact.map((line) => <li key={line.key}>{describeImpact(line)}</li>)}</ul>
        </Banner>
      )}

      {oldDate && (
        <Banner tone="info" actions={<TextButton onClick={() => { location.hash = `recetas/${recipe.id}` }}>Ver la versión actual</TextButton>}>
          Así era la receta el {dayLabel(oldDate).toLowerCase()}. Después se cambió.
        </Banner>
      )}

      <div className="rdetail">
      <div className="rdetail-side">
      <div className="rhero">
        {lastPhotoUrl
          ? <img src={lastPhotoUrl} alt={`Foto de ${recipe.name}`} />
          : <RecipeArt recipe={recipe} size="lg" />
        }
        <span className="rhero-buttons">
          <button type="button" className="rhero-btn rhero-back" aria-label={`Volver a ${ORIGIN_LABEL[origin]}`} onClick={handleBack}><Icon name="chev" className="rhero-chevron" /></button>
          {oldDate ? null : <button type="button" className="rhero-btn rhero-edit" aria-label="Editar receta" onClick={() => setEditing(true)}><Icon name="pencil" /></button>}
        </span>
      </div>

      <div className="rmeta">
        <div className="large"><h2 className="rname">{recipe.name}</h2></div>
        <div className="rmeta-row">
          <div className="rmeta-row-top">
            <span className="rmeta-item"><Icon name="clock" className="rmeta-ic" />{recipe.minutes} min</span>
            <span className="rmeta-item"><Icon name="fork" className="rmeta-ic" />{DISH_LABEL[dishKind(recipe)]}</span>
          </div>
          <div className="rmeta-row-bottom">
            <span className="rmeta-item"><Icon name="person" className="rmeta-ic" />Raciones</span>
            <Stepper value={servings} min={1} max={20} onChange={setServings} label="Raciones" />
          </div>
        </div>
      </div>
      {hasSteps && <button type="button" tabIndex={0} className="rcook" onClick={() => setCooking(true)}>Cocinar</button>}
      </div>

      <div className="rdetail-main">
      <SegmentedControl label="Contenido de la receta" value={tab} onChange={setTab} options={[{ value: 'ing', label: 'Ingredientes' }, { value: 'pasos', label: 'Pasos' }]} />

      {tab === 'ing' && (
        <GroupedSection header={`${recipe.ingredients.length} ingredientes`}>
          {recipe.ingredients.map((ing, i) => (
            <ListRow
              key={i}
              title={ing.name}
              trailing={<span className="sub">{`${scaleQty(ing.qty).toLocaleString('es-ES')} ${ing.unit}`}</span>}
              checked={checked.has(i)}
              onCheck={() => toggleCheck(i)}
              squareCheck
            />
          ))}
          {nChecked > 0 && <p className="hint">{nChecked} de {totalIngs} preparados.</p>}
        </GroupedSection>
      )}

      {tab === 'pasos' && (
        <GroupedSection header="Pasos">
          {!hasSteps ? (
            <p className="hint">Esta receta aún no tiene pasos. Añádelos con «Editar».</p>
          ) : (
            <ol className="steps">
              {recipe.steps.map((step, i) => (
                <li key={i}><span className="rstep-n" aria-hidden="true">{i + 1}</span><span>{step}</span></li>
              ))}
            </ol>
          )}
        </GroupedSection>
      )}

      </div>

      <section className="rphotos">
        <h3 className="ghead">Fotos</h3>
        <div className="group">
          {photos.length > 0 && (
            <div className="gallery">
              {photos.map((a) => (
                <div key={a.id} className="rphoto">
                  {s.photoUrls[a.id] && <img src={s.photoUrls[a.id]} alt={`Foto de ${recipe.name}`} />}
                  {a.status === 'local' && <span role="img" aria-label="Pendiente de enviar"><Icon name="cloud" className="rphoto-cloud" /></span>}
                </div>
              ))}
            </div>
          )}
          <label className="radd-photo">
            <span><Icon name="camera" className="kic-inline" /> Añadir foto</span>
            <input type="file" accept="image/*" className="vh" tabIndex={0} onChange={handlePhoto} />
          </label>
        </div>
        {photos.some((a) => a.status === 'local') && <p className="hint">Las fotos con la nube tachada están guardadas en este dispositivo y se enviarán al conectar.</p>}
      </section>
      </div>

      {hasSteps && <BottomActions primary={{ label: 'Cocinar', onClick: () => setCooking(true) }} />}
      {cooking && <CookMode recipe={recipe} servings={servings} onClose={() => setCooking(false)} />}
    </>
  )
}

