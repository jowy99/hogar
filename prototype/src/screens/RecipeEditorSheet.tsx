import { useEffect, useId, useState } from 'react'
import { FormRow, IconButton, Icon, Sheet, TextButton } from '../ui'
import { useDragZone, moveInList } from '../ui/drag/useDragZone'
import type { Recipe, RecipeIngredient } from '../core/model'
import { RECIPE_COLORS } from '../themes/temas'
import { addRecipe, updateRecipe } from '../state/store'
import './RecipeEditorSheet.css'

const UNITS = ['g', 'kg', 'ml', 'l', 'unidad', 'cucharada', 'diente', 'pizca']

interface Draft {
  name: string
  servings: string
  minutes: string
  ingredients: { key: string; name: string; qty: string; unit: string }[]
  steps: { key: string; text: string }[]
  color: Recipe['color']
}

type Field = 'name' | 'servings' | 'minutes' | 'ingredients' | 'color'

const key = () => crypto.randomUUID()
const blankIngredient = () => ({ key: key(), name: '', qty: '', unit: 'g' })

function toDraft(r?: Recipe): Draft {
  if (!r) return { name: '', servings: '4', minutes: '30', ingredients: [blankIngredient()], steps: [{ key: key(), text: '' }], color: undefined }
  return {
    name: r.name,
    servings: String(r.servings),
    minutes: String(r.minutes),
    ingredients: r.ingredients.map((i) => ({ key: key(), name: i.name, qty: String(i.qty).replace('.', ','), unit: i.unit })),
    steps: r.steps.map((text) => ({ key: key(), text })),
    color: r.color,
  }
}

const num = (v: string) => Number(v.replace(',', '.'))

/** Valida y convierte el borrador; devuelve el primer error para enfocar ese campo. */
function validate(d: Draft): { error: { field: Field; text: string } } | { recipe: Omit<Recipe, 'id' | 'version' | 'photoIds'> } {
  if (!d.name.trim()) return { error: { field: 'name', text: 'Escribe el nombre de la receta.' } }
  const servings = num(d.servings)
  if (!Number.isInteger(servings) || servings < 1) return { error: { field: 'servings', text: 'Las raciones deben ser un número entero desde 1.' } }
  const minutes = num(d.minutes)
  if (!Number.isInteger(minutes) || minutes < 1) return { error: { field: 'minutes', text: 'Escribe los minutos de preparación.' } }
  const ingredients: RecipeIngredient[] = d.ingredients
    .filter((i) => i.name.trim())
    .map((i) => ({ name: i.name.trim(), qty: num(i.qty) > 0 ? num(i.qty) : 0, unit: i.unit }))
  if (ingredients.length === 0) return { error: { field: 'ingredients', text: 'Añade al menos un ingrediente.' } }
  return { recipe: { name: d.name.trim(), servings, minutes, ingredients, steps: d.steps.map((s) => s.text.trim()).filter(Boolean), color: d.color } }
}

/** Crear o editar una receta. Al guardar una edición, las comidas que la usan siguen apuntando a ella. */
export function RecipeEditorSheet({ open, recipe, onClose, onCreated, onSaved }: { open: boolean; recipe?: Recipe; onClose: () => void; onCreated?: (id: string) => void; onSaved?: (before: Recipe, after: Recipe) => void }) {
  const uid = useId()
  const [d, setD] = useState<Draft>(() => toDraft(recipe))
  const [error, setError] = useState<{ field: Field; text: string } | null>(null)

  useEffect(() => { if (open) { setD(toDraft(recipe)); setError(null) } }, [open, recipe])

  const set = (patch: Partial<Draft>) => { setD((prev) => ({ ...prev, ...patch })); setError(null) }
  const setIngredient = (k: string, patch: Partial<Draft['ingredients'][number]>) =>
    set({ ingredients: d.ingredients.map((i) => (i.key === k ? { ...i, ...patch } : i)) })
  // El campo nuevo aún no existe al pulsar: se enfoca después de pintarlo.
  const [focusId, focusSoon] = useState<string | null>(null)
  useEffect(() => { if (focusId) document.getElementById(focusId)?.focus() }, [focusId])

  const addIngredient = () => { const n = blankIngredient(); set({ ingredients: [...d.ingredients, n] }); focusSoon(`${uid}-ing-${n.key}`) }
  const addStep = () => { const n = { key: key(), text: '' }; set({ steps: [...d.steps, n] }); focusSoon(`${uid}-step-${n.key}`) }

  const onDrop = (drop: { type: string; id: string; target: string; before: boolean }) => {
    if (drop.type === 'ing') {
      set({ ingredients: moveInList(d.ingredients, (i) => i.key, drop.id, drop.target, drop.before) })
    } else if (drop.type === 'step') {
      set({ steps: moveInList(d.steps, (s) => s.key, drop.id, drop.target, drop.before) })
    }
  }
  const ingZone = useDragZone<HTMLDivElement>(onDrop)
  const stepZone = useDragZone<HTMLDivElement>(onDrop)

  const save = async () => {
    const result = validate(d)
    if ('error' in result) {
      setError(result.error)
      const target = result.error.field === 'ingredients' ? `${uid}-ing-${d.ingredients[0]?.key}` : `${uid}-${result.error.field}`
      document.getElementById(target)?.focus()
      return
    }
    if (recipe) { await updateRecipe(recipe, result.recipe); onSaved?.(recipe, { ...recipe, ...result.recipe }) }
    else onCreated?.(await addRecipe(result.recipe))
    onClose()
  }

  const errorProps = (field: Field) => ({
    'aria-invalid': error?.field === field,
    'aria-describedby': error?.field === field ? `${uid}-err` : undefined,
  })

  return (
    <Sheet open={open} title={recipe ? 'Editar receta' : 'Nueva receta'} onCancel={onClose} onConfirm={() => void save()} confirmLabel="Guardar receta">
      {error && <p id={`${uid}-err`} className="hint form-error" role="alert">{error.text}</p>}

      <div className="group">
        <FormRow label="Nombre">
          <input id={`${uid}-name`} value={d.name} required autoComplete="off" {...errorProps('name')} onChange={(e) => set({ name: e.target.value })} />
        </FormRow>
        <FormRow label="Raciones">
          <input id={`${uid}-servings`} value={d.servings} inputMode="numeric" required {...errorProps('servings')} onChange={(e) => set({ servings: e.target.value })} />
        </FormRow>
        <FormRow label="Minutos">
          <input id={`${uid}-minutes`} value={d.minutes} inputMode="numeric" required {...errorProps('minutes')} onChange={(e) => set({ minutes: e.target.value })} />
        </FormRow>
        <fieldset className="rc-pick">
          <legend>Color en el menú</legend>
          <label className="rc-item"><input type="radio" name="rc" checked={!d.color} onChange={() => set({ color: undefined })} /><span className="rc-dot rc-auto" aria-hidden="true" /><span className="vh">El del tema</span></label>
          {RECIPE_COLORS.map((c) => (
            <label key={c} className="rc-item"><input type="radio" name="rc" checked={d.color === c} onChange={() => set({ color: c })} /><span className="rc-dot" style={{ background: `var(--rc-${c})` }} aria-hidden="true" /><span className="vh">{c === 'ambar' ? 'ámbar' : c}</span></label>
          ))}
        </fieldset>
      </div>

      <h4 className="ghead">Ingredientes</h4>
      <div ref={ingZone} className="group">
        {d.ingredients.map((ing, n) => (
          <fieldset key={ing.key} className="ing-row" data-drag={`ing:${ing.key}`} data-handle-only="" data-drop={ing.key} data-accept="ing" data-sort="" {...(n === 0 ? errorProps('ingredients') : {})}>
            <legend className="vh">Ingrediente {n + 1}</legend>
            <button tabIndex={0} type="button" className="drag-handle ing-handle" data-handle="" aria-label={`Mover ingrediente ${n + 1}: flechas arriba y abajo`} onKeyDown={(e) => {
              const dir = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
              if (dir === 0) return
              e.preventDefault()
              const target = n + dir
              const list = d.ingredients
              const item = list[n]
              const rest = list.filter((_, i) => i !== n)
              const insertAt = target < 0 ? 0 : target >= rest.length ? rest.length : target
              set({ ingredients: [...rest.slice(0, insertAt), item, ...rest.slice(insertAt)] })
            }}><Icon name="grip" /></button>
            <label className="vh" htmlFor={`${uid}-ing-${ing.key}`}>Nombre del ingrediente {n + 1}</label>
            <input id={`${uid}-ing-${ing.key}`} className="ing-name" value={ing.name} placeholder="Ingrediente" autoComplete="off" onChange={(e) => setIngredient(ing.key, { name: e.target.value })} />
            <label className="vh" htmlFor={`${uid}-qty-${ing.key}`}>Cantidad del ingrediente {n + 1}</label>
            <input id={`${uid}-qty-${ing.key}`} className="ing-qty" value={ing.qty} inputMode="decimal" placeholder="0" autoComplete="off" onChange={(e) => setIngredient(ing.key, { qty: e.target.value })} />
            <label className="vh" htmlFor={`${uid}-unit-${ing.key}`}>Unidad del ingrediente {n + 1}</label>
            <select id={`${uid}-unit-${ing.key}`} className="ing-unit" value={ing.unit} onChange={(e) => setIngredient(ing.key, { unit: e.target.value })}>
              {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
            <IconButton icon="trash" label={`Quitar ingrediente ${n + 1}`} onClick={() => set({ ingredients: d.ingredients.filter((i) => i.key !== ing.key) })} />
          </fieldset>
        ))}
      </div>
      <TextButton onClick={addIngredient}>Añadir ingrediente</TextButton>

      <h4 className="ghead">Pasos</h4>
      <div ref={stepZone} className="group">
        {d.steps.map((step, n) => (
          <div key={step.key} className="step-row" data-drag={`step:${step.key}`} data-handle-only="" data-drop={step.key} data-accept="step" data-sort="">
            <button tabIndex={0} type="button" className="drag-handle" data-handle="" aria-label={`Mover paso ${n + 1}: flechas arriba y abajo`} onKeyDown={(e) => {
              const dir = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
              if (dir === 0) return
              e.preventDefault()
              const target = n + dir
              const list = d.steps
              const item = list[n]
              const rest = list.filter((_, i) => i !== n)
              const insertAt = target < 0 ? 0 : target >= rest.length ? rest.length : target
              set({ steps: [...rest.slice(0, insertAt), item, ...rest.slice(insertAt)] })
            }}><Icon name="grip" /></button>
            <label htmlFor={`${uid}-step-${step.key}`} className="step-n">{n + 1}<span className="vh">. Paso {n + 1}</span></label>
            <textarea id={`${uid}-step-${step.key}`} value={step.text} rows={2} onChange={(e) => set({ steps: d.steps.map((x) => (x.key === step.key ? { ...x, text: e.target.value } : x)) })} />
            <IconButton icon="trash" label={`Quitar paso ${n + 1}`} onClick={() => set({ steps: d.steps.filter((x) => x.key !== step.key) })} />
          </div>
        ))}
      </div>
      <TextButton onClick={addStep}>Añadir paso</TextButton>
      {recipe && <p className="hint">Las comidas del menú que usan esta receta verán los cambios. Revisa la compra prevista si cambian los ingredientes.</p>}
    </Sheet>
  )
}
