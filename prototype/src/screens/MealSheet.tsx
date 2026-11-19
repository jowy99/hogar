import { useEffect, useId, useState } from 'react'
import { FormRow, SegmentedControl, Sheet, Stepper, Chip, ChipBar } from '../ui'
import type { Meal } from '../core/model'
import { addMeal, updateMeal, useStore } from '../state/store'
import { dayLabel } from '../state/dates'
import { useWeek } from '../state/week'
import { KIND_LABEL, mealAttendees, mealKind } from '../core/mealParts'

const SLOTS: { value: Meal['slot']; label: string }[] = [{ value: 'comida', label: 'Comida' }, { value: 'cena', label: 'Cena' }]
const NO_RECIPE = ''

export interface MealTarget { date: string; slot: Meal['slot'] }

/** Añadir una comida en un hueco o cambiar y mover una existente. Un hueco admite una sola comida. */
export function MealSheet({ open, meal, target, onClose }: { open: boolean; meal?: Meal; target?: MealTarget; onClose: () => void }) {
  const s = useStore()
  const week = useWeek()
  const uid = useId()
  const [date, setDate] = useState(week.dates[0])
  const [slot, setSlot] = useState<Meal['slot']>('comida')
  const [recipeId, setRecipeId] = useState(NO_RECIPE)
  const [note, setNote] = useState('')
  const [servings, setServings] = useState(4)
  const [servingsTouched, setServingsTouched] = useState(false)
  const [error, setError] = useState('')
  const [kind, setKind] = useState<'cocinar' | 'sobras' | 'fuera'>('cocinar')
  const [dessertId, setDessertId] = useState('')
  const [attendees, setAttendees] = useState<string[]>([])

  useEffect(() => {
    if (!open) return
    setDate(meal?.date ?? target?.date ?? week.dates[0])
    setSlot(meal?.slot ?? target?.slot ?? 'comida')
    setRecipeId(meal?.recipeId ?? NO_RECIPE)
    setNote(meal && !meal.recipeId ? meal.title : '')
    setServings(meal?.servings ?? 4)
    setServingsTouched(!!meal)
    setError('')
    setKind(meal ? mealKind(meal) : 'cocinar')
    setDessertId(meal?.dessertRecipeId ?? '')
    setAttendees(meal ? mealAttendees(meal, s.members.map((m) => m.id)) : s.members.map((m) => m.id))
  }, [open, meal, target, s.members])

  useEffect(() => {
    if (!servingsTouched && attendees.length > 0) {
      setServings(attendees.length)
    }
  }, [attendees, servingsTouched])

  const days = date && !week.dates.includes(date) ? [date, ...week.dates] : week.dates

  const save = () => {
    if (attendees.length === 0) { setError('Elige al menos una persona.'); return }
    const recipe = recipeId ? s.recipes.find((r) => r.id === recipeId) : undefined
    if (kind === 'cocinar' && !recipe && !note.trim()) { setError('Elige una receta o escribe qué se come.'); document.getElementById(`${uid}-note`)?.focus(); return }
    const title = kind === 'cocinar'
      ? (recipe ? recipe.name : note.trim())
      : (note.trim() || KIND_LABEL[kind])
    const taken = s.meals.find((m) => m.date === date && m.slot === slot && m.id !== meal?.id)
    if (taken) { setError(`Ese hueco ya tiene «${taken.title}». Quítala o elige otro día.`); document.getElementById(`${uid}-date`)?.focus(); return }
    const allMemberIds = s.members.map((m) => m.id)
    const data: { date: string; slot: Meal['slot']; title: string; servings: number; recipeId?: string; kind: 'cocinar' | 'sobras' | 'fuera'; dessertRecipeId?: string; attendees?: string[] } = {
      date, slot, title, servings,
      kind,
      recipeId: kind === 'cocinar' && recipe ? recipe.id : undefined,
      dessertRecipeId: kind === 'cocinar' && dessertId ? dessertId : undefined,
      attendees: attendees.length < allMemberIds.length ? attendees : undefined,
    }
    void (meal ? updateMeal(meal, data) : addMeal(data))
    onClose()
  }

  return (
    <Sheet open={open} title={meal ? 'Cambiar comida' : 'Añadir comida'} onCancel={onClose} onConfirm={save} confirmLabel="Guardar comida">
      {error && <p id={`${uid}-err`} className="hint form-error" role="alert">{error}</p>}
      <SegmentedControl label="Qué se hace" value={kind} onChange={setKind} options={[{ value: 'cocinar', label: 'Cocinar' }, { value: 'sobras', label: 'Sobras' }, { value: 'fuera', label: 'Comer fuera' }]} />
      <div className="group">
        <FormRow label="Día">
          <select id={`${uid}-date`} value={date} aria-describedby={error ? `${uid}-err` : undefined} onChange={(e) => { setDate(e.target.value); setError('') }}>
            {days.map((d) => <option key={d} value={d}>{dayLabel(d)}</option>)}
          </select>
        </FormRow>
        {/* Junto al día: «cuándo» se elige de una vez, no al final de la hoja. */}
        <FormRow label="Momento">
          <select id={`${uid}-slot`} value={slot} onChange={(e) => { setSlot(e.target.value as typeof slot); setError('') }}>
            {SLOTS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </FormRow>
        {kind === 'cocinar' && (
          <>
            <FormRow label="Receta">
              <select id={`${uid}-recipe`} value={recipeId} onChange={(e) => { setRecipeId(e.target.value); setError('') }}>
                <option value={NO_RECIPE}>Sin receta</option>
                {s.recipes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </FormRow>
            <FormRow label="Postre">
              <select value={dessertId} onChange={(e) => setDessertId(e.target.value)}>
                <option value="">Sin postre</option>
                {s.recipes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </FormRow>
            {recipeId === NO_RECIPE && (
              <FormRow label="Qué se come">
                <input id={`${uid}-note`} value={note} placeholder="Por ejemplo, lentejas" autoComplete="off" aria-invalid={!!error && !note.trim()} aria-describedby={error ? `${uid}-err` : undefined} onChange={(e) => { setNote(e.target.value); setError('') }} />
              </FormRow>
            )}
          </>
        )}
        {kind !== 'cocinar' && (
          <FormRow label="Nota">
            <input id={`${uid}-note`} value={note} placeholder="Opcional" autoComplete="off" onChange={(e) => setNote(e.target.value)} />
          </FormRow>
        )}
        <div className="frow">
          <span id={`${uid}-serv`}>Raciones</span>
          <Stepper value={servings} min={1} max={20} onChange={(v) => { setServings(v); setServingsTouched(true); }} label="Raciones" />
        </div>
      </div>
      <h4 className="ghead">Quién come</h4>
      <ChipBar label="Quién come">
        {s.members.map((m) => (
          <Chip key={m.id} label={m.name} selected={attendees.includes(m.id)} onToggle={() => setAttendees((prev) => prev.includes(m.id) ? prev.filter((id) => id !== m.id) : [...prev, m.id])} />
        ))}
      </ChipBar>
    </Sheet>
  )
}
