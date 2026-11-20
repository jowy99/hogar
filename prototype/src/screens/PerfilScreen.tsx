import { useState, type KeyboardEvent } from 'react'
import { Banner, EmptyState, FormRow, GroupedSection, LargeTitleHeader, ListRow, SegmentedControl, Sheet, TextButton, HeaderButton } from '../ui'
import { profileOf, saveProfile, useStore } from '../state/store'
import type { DietaryRestriction, Taste } from '../core/model'
import './PerfilScreen.css'

const KIND_LABEL: Record<DietaryRestriction['kind'], string> = { allergy: 'Alergia', intolerance: 'Intolerancia', diet: 'Dieta' }
const KINDS = (Object.keys(KIND_LABEL) as DietaryRestriction['kind'][]).map((k) => ({ value: k, label: KIND_LABEL[k] }))
const SENTIMENTS: { value: Taste['sentiment']; label: string }[] = [{ value: 'likes', label: 'Le gusta' }, { value: 'dislikes', label: 'No le gusta' }]
const MAX_LABEL = 60

/** Enter confirma, salvo mientras un teclado con composición (IME) está escribiendo. */
const onEnter = (fn: () => void) => (e: KeyboardEvent<HTMLInputElement>) => {
  if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); fn() }
}

export function PerfilScreen({ memberId, onBack }: { memberId: string; onBack: () => void }) {
  const s = useStore()
  const member = s.members.find((m) => m.id === memberId)
  const profile = profileOf(s, memberId)
  const [sheet, setSheet] = useState<'restriction' | 'taste' | null>(null)

  if (!member) {
    return (
      <>
        <LargeTitleHeader title="Comensal" leading={<HeaderButton label="Ajustes" hidden={{ before: 'Volver a' }} onClick={onBack} back />} />
        <EmptyState text="Esta persona ya no está en el hogar." />
      </>
    )
  }

  const restrictions = profile?.restrictions ?? []
  const tastes = profile?.tastes ?? []
  const confirmed = (sentiment: Taste['sentiment']) => tastes.filter((t) => t.confirmed && t.sentiment === sentiment)
  const suggestions = tastes.filter((t) => !t.confirmed)
  const hasConsent = !!profile?.consentAt

  const setRestrictions = (next: DietaryRestriction[]) => void saveProfile(memberId, { restrictions: next })
  const setTastes = (next: Taste[]) => void saveProfile(memberId, { tastes: next })
  const removeTaste = (t: Taste) => setTastes(tastes.filter((x) => x !== t))

  const tasteRows = (list: Taste[]) => list.map((t) => (
    <ListRow
      key={`${t.sentiment}-${t.label}`}
      title={t.label}
      swipeActions={[{ label: 'Olvidar', tone: 'del', onSelect: () => removeTaste(t) }]}
      menuItems={[{ label: 'Olvidar', icon: 'trash', danger: true, onSelect: () => removeTaste(t) }]}
    />
  ))

  return (
    <>
      <LargeTitleHeader
        eyebrow="Comensal"
        title={member.name}
        subtitle="Lo usan el menú, la compra y las propuestas."
        leading={<HeaderButton label="Ajustes" hidden={{ before: 'Volver a' }} onClick={onBack} back />}
      />

      {!hasConsent && (
        <Banner tone="warn" actions={<TextButton onClick={() => void saveProfile(memberId, { consentAt: new Date().toISOString() })}>Dar permiso</TextButton>}>
          <strong>Las alergias son datos de salud.</strong> Guárdalas solo con el permiso de {member.name}
          {member.role === 'menor' ? ' y de quien tenga su tutela' : ''}.
        </Banner>
      )}

      <GroupedSection header="Alergias y dietas">
        {restrictions.map((r) => (
          <ListRow
            key={`${r.kind}-${r.label}`}
            title={r.label}
            subtitle={r.strict ? `${KIND_LABEL[r.kind]} · Estricta, ni trazas` : KIND_LABEL[r.kind]}
            swipeActions={[{ label: 'Quitar', tone: 'del', onSelect: () => setRestrictions(restrictions.filter((x) => x !== r)) }]}
            menuItems={[{ label: 'Quitar', icon: 'trash', danger: true, onSelect: () => setRestrictions(restrictions.filter((x) => x !== r)) }]}
          />
        ))}
        {hasConsent
          ? <ListRow title={<span className="accent-text">Añadir alergia o dieta</span>} onClick={() => setSheet('restriction')} />
          : <ListRow title={<span className="sub">Da permiso para añadir alergias</span>} />}
      </GroupedSection>

      {suggestions.length > 0 && (
        <GroupedSection header="Sugerencias de la app">
          {suggestions.map((t) => (
            <ListRow
              key={`sug-${t.sentiment}-${t.label}`}
              title={t.label}
              subtitle={t.sentiment === 'likes' ? 'Parece que le gusta' : 'Parece que no le gusta'}
              trailing={
                <span className="taste-actions">
                  <TextButton onClick={() => setTastes(tastes.map((x) => (x === t ? { ...x, confirmed: true } : x)))}>Aceptar</TextButton>
                  <TextButton onClick={() => removeTaste(t)}>Descartar</TextButton>
                </span>
              }
            />
          ))}
        </GroupedSection>
      )}

      <GroupedSection header="Le gusta">
        {tasteRows(confirmed('likes'))}
        <ListRow title={<span className="accent-text">Añadir gusto</span>} onClick={() => setSheet('taste')} />
      </GroupedSection>

      {confirmed('dislikes').length > 0 && <GroupedSection header="No le gusta">{tasteRows(confirmed('dislikes'))}</GroupedSection>}

      <p className="hint">Pueden cambiarlo {member.name} y quien administra el hogar. Lo que la app recuerda se puede olvidar en cualquier momento.</p>

      <RestrictionSheet
        open={sheet === 'restriction'}
        onClose={() => setSheet(null)}
        onAdd={(r) => setRestrictions([...restrictions.filter((x) => x.label.toLowerCase() !== r.label.toLowerCase()), r])}
      />
      <TasteSheet
        open={sheet === 'taste'}
        onClose={() => setSheet(null)}
        onAdd={(t) => setTastes([...tastes.filter((x) => x.label.toLowerCase() !== t.label.toLowerCase()), t])}
      />
    </>
  )
}

function useLabelField(emptyMessage: string) {
  const [label, setLabel] = useState('')
  const [error, setError] = useState('')
  const validate = () => {
    const v = label.trim()
    if (!v) { setError(emptyMessage); return null }
    return v
  }
  const reset = () => { setLabel(''); setError('') }
  return { label, setLabel: (v: string) => { setLabel(v); setError('') }, error, validate, reset }
}

function LabelInput({ id, label, field, onSubmit }: { id: string; label: string; field: ReturnType<typeof useLabelField>; onSubmit: () => void }) {
  return (
    <>
      <div className="group perfil-field">
        <FormRow label={label}>
          <input
            id={id}
            value={field.label}
            maxLength={MAX_LABEL}
            required
            autoComplete="off"
            enterKeyHint="done"
            aria-invalid={!!field.error}
            aria-describedby={field.error ? `${id}-err` : undefined}
            onChange={(e) => field.setLabel(e.target.value)}
            onKeyDown={onEnter(onSubmit)}
          />
        </FormRow>
      </div>
      {field.error && <p id={`${id}-err`} className="hint form-error" role="alert">{field.error}</p>}
    </>
  )
}

function RestrictionSheet({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (r: DietaryRestriction) => void }) {
  const field = useLabelField('Escribe qué no puede comer, por ejemplo «Frutos secos».')
  const [kind, setKind] = useState<DietaryRestriction['kind']>('allergy')
  const [strict, setStrict] = useState(true)
  const close = () => { field.reset(); setKind('allergy'); setStrict(true); onClose() }
  const confirm = () => {
    const label = field.validate()
    if (!label) { document.getElementById('pr-label')?.focus(); return }
    onAdd({ kind, label, strict })
    close()
  }
  return (
    <Sheet open={open} title="Alergia o dieta" onCancel={close} onConfirm={confirm} confirmLabel="Añadir">
      <LabelInput id="pr-label" label="Alimento o dieta" field={field} onSubmit={confirm} />
      <h4 className="ghead">Tipo</h4>
      <SegmentedControl label="Tipo" value={kind} onChange={setKind} options={KINDS} />
      <div className="group perfil-switch">
        <label className="frow">
          <span>Estricta, ni trazas</span>
          <input type="checkbox" {...({ switch: '' } as object)} checked={strict} onChange={(e) => setStrict(e.target.checked)} />
        </label>
      </div>
      <p className="hint">El menú no propondrá recetas con este alimento. La app no revisa etiquetas de productos comprados.</p>
    </Sheet>
  )
}

function TasteSheet({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (t: Taste) => void }) {
  const field = useLabelField('Escribe un plato o ingrediente.')
  const [sentiment, setSentiment] = useState<Taste['sentiment']>('likes')
  const close = () => { field.reset(); setSentiment('likes'); onClose() }
  const confirm = () => {
    const label = field.validate()
    if (!label) { document.getElementById('pt-label')?.focus(); return }
    onAdd({ label, sentiment, confirmed: true })
    close()
  }
  return (
    <Sheet open={open} title="Gusto" onCancel={close} onConfirm={confirm} confirmLabel="Añadir">
      <LabelInput id="pt-label" label="Plato o ingrediente" field={field} onSubmit={confirm} />
      <h4 className="ghead">Preferencia</h4>
      <SegmentedControl label="Preferencia" value={sentiment} onChange={setSentiment} options={SENTIMENTS} />
    </Sheet>
  )
}
