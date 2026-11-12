import { useEffect, useId, useState } from 'react'
import { FormRow, IconButton, SegmentedControl, Sheet } from '../ui'
import type { Meal } from '../core/model'
import { addMeal, updateMeal, useStore } from '../state/store'
import { dayLabel, WEEK } from '../state/dates'

const SLOTS: { value: Meal['slot']; label: string }[] = [{ value: 'comida', label: 'Comida' }, { value: 'cena', label: 'Cena' }]
const NO_RECIPE = ''

export interface MealTarget { date: string; slot: Meal['slot'] }

/** Añadir una comida en un hueco o cambiar y mover una existente. Un hueco admite una sola comida. */
export function MealSheet({ open, meal, target, onClose }: { open: boolean; meal?: Meal; target?: MealTarget; onClose: () => void }) {
  const s = useStore()
  const uid = useId()
  const [date, setDate] = useState(WEEK[0])
  const [slot, setSlot] = useState<Meal['slot']>('comida')
  const [recipeId, setRecipeId] = useState(NO_RECIPE)
  const [note, setNote] = useState('')
  const [servings, setServings] = useState(4)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setDate(meal?.date ?? target?.date ?? WEEK[0])
    setSlot(meal?.slot ?? target?.slot ?? 'comida')
    setRecipeId(meal?.recipeId ?? NO_RECIPE)
    setNote(meal && !meal.recipeId ? meal.title : '')
    setServings(meal?.servings ?? 4)
    setError('')
  }, [open, meal, target])

  const save = () => {
    const recipe = s.recipes.find((r) => r.id === recipeId)
    const title = recipe ? recipe.name : note.trim()
    if (!title) { setError('Elige una receta o escribe qué se come.'); document.getElementById(`${uid}-note`)?.focus(); return }
    const taken = s.meals.find((m) => m.date === date && m.slot === slot && m.id !== meal?.id)
    if (taken) { setError(`Ese hueco ya tiene «${taken.title}». Quítala o elige otro día.`); document.getElementById(`${uid}-date`)?.focus(); return }
    const data = { date, slot, title, servings, recipeId: recipe?.id }
    void (meal ? updateMeal(meal, data) : addMeal(data))
    onClose()
  }

  return (
    <Sheet open={open} title={meal ? 'Cambiar comida' : 'Añadir comida'} onCancel={onClose} onConfirm={save} confirmLabel="Guardar comida">
      {error && <p id={`${uid}-err`} className="hint form-error" role="alert">{error}</p>}
      <div className="group">
        <FormRow label="Día">
          <select id={`${uid}-date`} value={date} aria-describedby={error ? `${uid}-err` : undefined} onChange={(e) => { setDate(e.target.value); setError('') }}>
            {WEEK.map((d) => <option key={d} value={d}>{dayLabel(d)}</option>)}
          </select>
        </FormRow>
        <FormRow label="Receta">
          <select id={`${uid}-recipe`} value={recipeId} onChange={(e) => { setRecipeId(e.target.value); setError('') }}>
            <option value={NO_RECIPE}>Sin receta</option>
            {s.recipes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </FormRow>
        {recipeId === NO_RECIPE && (
          <FormRow label="Qué se come">
            <input id={`${uid}-note`} value={note} autoComplete="off" aria-invalid={!!error && !note.trim()} aria-describedby={error ? `${uid}-err` : undefined} onChange={(e) => { setNote(e.target.value); setError('') }} />
          </FormRow>
        )}
        <div className="frow">
          <span id={`${uid}-serv`}>Raciones</span>
          <span className="stepper" role="group" aria-labelledby={`${uid}-serv`}>
            <IconButton icon="minus" label="Menos raciones" onClick={() => setServings((v) => Math.max(1, v - 1))} />
            <span aria-live="polite">{servings}</span>
            <IconButton icon="plus" label="Más raciones" onClick={() => setServings((v) => Math.min(20, v + 1))} />
          </span>
        </div>
      </div>
      <h4 className="ghead">Momento</h4>
      <SegmentedControl label="Momento" value={slot} onChange={(v) => { setSlot(v); setError('') }} options={SLOTS} />
    </Sheet>
  )
}
