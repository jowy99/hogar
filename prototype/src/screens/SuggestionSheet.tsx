import { useEffect, useId, useState } from 'react'
import { FormRow, GroupedSection, ListRow, Sheet, TextButton } from '../ui'
import type { Meal, MealSuggestion } from '../core/model'
import { acceptSuggestion, ME, myRole, respondSuggestion, suggestMeal, useStore, withdrawSuggestion } from '../state/store'
import { canModerate, canWithdraw, pendingFor } from '../core/suggestions'
import { dayLabel } from '../state/dates'

export function SuggestionSheet({ open, meal, onClose }: { open: boolean; meal?: Meal; onClose: () => void }) {
  const s = useStore()
  const uid = useId()
  const [error, setError] = useState('')
  const [replyTarget, setReplyTarget] = useState<MealSuggestion | null>(null)
  const [replyText, setReplyText] = useState('')
  const [dish, setDish] = useState('')
  const [recipeId, setRecipeId] = useState('')

  useEffect(() => {
    if (!open) return
    setError('')
    setReplyTarget(null)
    setReplyText('')
    setDish('')
    setRecipeId('')
  }, [open])

  if (!meal) return null

  const pending = pendingFor(meal.id, s.suggestions)
  const role = myRole(s)
  const isModerator = canModerate(role)

  const handleAccept = async (sug: MealSuggestion) => {
    const reason = await acceptSuggestion(sug)
    if (reason) { setError(reason); return }
    onClose()
  }

  const handleReply = () => {
    if (!replyTarget) return
    const text = replyText.trim()
    if (!text) { setError('Escribe la respuesta.'); return }
    respondSuggestion(replyTarget, 'reply', text)
    setReplyTarget(null)
    setReplyText('')
    setError('')
  }

  const handleSubmit = () => {
    const title = dish.trim()
    const selectedRecipe = recipeId ? recipeId : null
    const finalTitle = title || (selectedRecipe ? s.recipes.find((r) => r.id === selectedRecipe)?.name ?? '' : '')
    if (!finalTitle) { setError('Escribe qué plato propones.'); return }
    suggestMeal(meal, finalTitle, selectedRecipe)
    setDish('')
    setRecipeId('')
    setError('')
  }

  const memberName = (id: string) => s.members.find((m) => m.id === id)?.name ?? id

  return (
    <Sheet open={open} title="Sugerencias" onCancel={onClose}>
      {error && <p id={`${uid}-err`} className="hint form-error" role="alert">{error}</p>}
      <p className="hint">
        {meal.slot === 'comida' ? 'Comida' : 'Cena'} del {dayLabel(meal.date)} · ahora: {meal.title}
      </p>
      <GroupedSection header="Propuestas">
        {pending.length === 0 && <ListRow title={<span className="sub">{`Nadie ha sugerido nada para esta ${meal.slot}.`}</span>} />}
        {pending.map((sug) => (
          <ListRow
            key={sug.id}
            title={sug.title}
            subtitle={`Propone ${memberName(sug.proposedBy)}${sug.reply ? ` · «${sug.reply}»` : ''}${sug.status === 'more_requested' ? ' · Pidieron otra opción' : ''}`}
            trailing={
              <span className="taste-actions">
                {isModerator ? (
                  <>
                    <TextButton onClick={() => void handleAccept(sug)}>Aceptar</TextButton>
                    <TextButton onClick={() => respondSuggestion(sug, 'dismiss')}>Descartar</TextButton>
                  </>
                ) : canWithdraw(sug, ME) ? (
                  <TextButton onClick={() => void withdrawSuggestion(sug)}>Retirar</TextButton>
                ) : null}
              </span>
            }
            menuItems={isModerator ? [
              { label: 'Aceptar', icon: 'check', onSelect: () => void handleAccept(sug) },
              { label: 'Pedir otra opción', icon: 'arrow', onSelect: () => respondSuggestion(sug, 'more') },
              { label: 'Responder', icon: 'pencil', onSelect: () => { setReplyTarget(sug); setReplyText(sug.reply ?? '') } },
              { label: 'Descartar', icon: 'trash', danger: true, onSelect: () => respondSuggestion(sug, 'dismiss') },
            ] : []}
          />
        ))}
      </GroupedSection>
      {replyTarget && (
        <div className="group">
          <FormRow label="Respuesta">
            <input
              id={`${uid}-reply`}
              autoFocus
              value={replyText}
              maxLength={280}
              autoComplete="off"
              aria-invalid={!!error && !replyText.trim()}
              aria-describedby={error ? `${uid}-err` : undefined}
              onChange={(e) => { setReplyText(e.target.value); setError('') }}
            />
          </FormRow>
          <TextButton onClick={handleReply}>Enviar respuesta</TextButton>
        </div>
      )}
      <h4 className="ghead">Sugerir otro plato</h4>
      <div className="group">
        <FormRow label="Plato">
          <input
            id={`${uid}-dish`}
            value={dish}
            maxLength={80}
            autoComplete="off"
            onChange={(e) => { setDish(e.target.value); setError('') }}
          />
        </FormRow>
        <FormRow label="Receta">
          <select value={recipeId} onChange={(e) => { setRecipeId(e.target.value); setError('') }}>
            <option value="">Sin receta</option>
            {s.recipes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </FormRow>
        <TextButton onClick={handleSubmit}>Enviar sugerencia</TextButton>
      </div>
    </Sheet>
  )
}

