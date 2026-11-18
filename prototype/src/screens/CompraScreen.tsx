import { useEffect, useState } from 'react'
import { Banner, Chip, ChipBar, EmptyState, FormRow, GroupedSection, LargeTitleHeader, ListRow, Sheet, TextButton, HeaderButton } from '../ui'
import './columns.css'
import { useStore, addShoppingItem, applyShoppingPlan, deleteShoppingItem, shoppingPlanOf, togglePurchased } from '../state/store'
import { groupByAisle } from '../core/aisles'
import type { ShoppingItem } from '../core/model'
import './CompraScreen.css'

type Unit = 'ud' | 'g' | 'kg' | 'ml' | 'l'
const UNITS: Unit[] = ['ud', 'g', 'kg', 'ml', 'l']

const PLURAL: Record<string, string> = { unidad: 'unidades', cucharada: 'cucharadas', diente: 'dientes', pizca: 'pizcas', barra: 'barras', botella: 'botellas' }
const fmt = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 })

/** Cantidad legible: 2000 g → 2 kg, 1500 ml → 1,5 l, 2 unidad → 2 unidades. */
function amount(i: { qty: number; unit: string }): string {
  if (i.unit === 'g' && i.qty >= 1000) return `${fmt.format(i.qty / 1000)} kg`
  if (i.unit === 'ml' && i.qty >= 1000) return `${fmt.format(i.qty / 1000)} l`
  const unit = i.qty !== 1 && PLURAL[i.unit] ? PLURAL[i.unit] : i.unit
  return `${fmt.format(i.qty)} ${unit}`
}

export function CompraScreen() {
  const s = useStore()
  const [sheet, setSheet] = useState(false)
  const [planOpen, setPlanOpen] = useState(false)
  const [showPurchased, setShowPurchased] = useState(false)
  const [byAisle, setByAisle] = useState(() => { try { return localStorage.getItem('compra-pasillos') === '1' } catch { return false } })

  const porComprar = s.shopping.filter((i) => !i.purchased)
  const comprado = s.shopping.filter((i) => i.purchased)

  useEffect(() => {
    try { localStorage.setItem('compra-pasillos', byAisle ? '1' : '0') } catch { /* noop */ }
  }, [byAisle])

  const hasPending = porComprar.length > 0
  useEffect(() => {
    if (!byAisle || !hasPending) return
    let cancelled = false
    let lock: WakeLockSentinel | null = null
    const acquire = () => {
      if (cancelled || !('wakeLock' in navigator)) return
      navigator.wakeLock.request('screen')
        .then((l) => { if (cancelled) void l.release(); else lock = l })
        .catch(() => { /* permiso denegado o sin soporte: la lista sigue funcionando */ })
    }
    acquire()
    const onVisible = () => { if (!document.hidden) acquire() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      try { lock?.release() } catch { /* noop */ }
    }
  }, [byAisle, hasPending])
  const plan = shoppingPlanOf(s)
  const planChanges = plan.create.length + plan.update.length + plan.remove.length

  const itemRow = (item: ShoppingItem) => (
    <ListRow
      key={item.id}
      title={item.name}
      subtitle={item.source === 'menu' || (item.review && !item.purchased) ? (
        <>
          {item.source === 'menu' && 'Del menú'}
          {item.review && !item.purchased && <span className="review">{item.source === 'menu' ? ' · ' : ''}Revisar: {item.review}</span>}
        </>
      ) : undefined}
      trailing={<span className="sub">{amount(item)}</span>}
      checked={item.purchased}
      onCheck={() => void togglePurchased(item)}
      swipeActions={[
        ...(item.purchased ? [{ label: 'Deshacer', tone: 'ok' as const, onSelect: () => void togglePurchased(item) }] : []),
        { label: 'Borrar', tone: 'del', onSelect: () => void deleteShoppingItem(item) },
      ]}
      menuItems={[
        ...(item.purchased ? [{ label: 'Deshacer', icon: 'check' as const, onSelect: () => void togglePurchased(item) }] : []),
        { label: 'Borrar', icon: 'trash', danger: true, onSelect: () => void deleteShoppingItem(item) },
      ]}
    />
  )

  return (
    <>
      <LargeTitleHeader
        title="Compra"
        subtitle={`${porComprar.length} por comprar`}
        actions={<>
          <HeaderButton label="Desde el menú" hidden={{ before: 'Actualizar' }} onClick={() => setPlanOpen(true)} />
          <HeaderButton label="Añadir" hidden={{ after: 'artículo' }} onClick={() => setSheet(true)} strong />
        </>}
      />

      {planChanges > 0 && (
        <Banner actions={<TextButton onClick={() => setPlanOpen(true)}>Revisar la compra prevista</TextButton>}>
          <span>El menú ha cambiado y hay {planChanges} {planChanges === 1 ? 'cambio' : 'cambios'} para la compra.</span>
        </Banner>
      )}

      {porComprar.length > 0 && (
        <>
          <ChipBar label="Modo de lista">
            <Chip label="Por pasillos" selected={byAisle} onToggle={() => setByAisle((v) => !v)} />
          </ChipBar>
          {byAisle && 'wakeLock' in navigator && (
            <p className="hint">La pantalla se mantiene encendida mientras compras.</p>
          )}
          {byAisle
            ? <div className="cols">{groupByAisle(porComprar).map((g) => <GroupedSection key={g.aisle} header={g.label} area="compra">{g.items.map(itemRow)}</GroupedSection>)}</div>
            : <GroupedSection header="Por comprar" area="compra">{porComprar.map(itemRow)}</GroupedSection>}
        </>
      )}
      {porComprar.length === 0 && (
        <EmptyState text="No queda nada por comprar." action={<TextButton onClick={() => setSheet(true)}>Añadir artículo</TextButton>} />
      )}

      {showPurchased && comprado.length > 0 && <GroupedSection header="Comprado" area="compra">{comprado.map(itemRow)}</GroupedSection>}

      {comprado.length > 0 && (
        <TextButton onClick={() => setShowPurchased((v) => !v)}>
          {showPurchased ? `Ocultar comprado (${comprado.length})` : `Mostrar comprado (${comprado.length})`}
        </TextButton>
      )}

      <PlanSheet open={planOpen} plan={plan} onClose={() => setPlanOpen(false)} />
      <NewItemSheet open={sheet} onClose={() => setSheet(false)} />
    </>
  )
}

function PlanSheet({ open, plan, onClose }: { open: boolean; plan: ReturnType<typeof shoppingPlanOf>; onClose: () => void }) {
  const empty = plan.create.length + plan.update.length + plan.remove.length === 0
  return (
    <Sheet
      open={open}
      title="Compra prevista"
      onCancel={onClose}
      onConfirm={empty ? undefined : () => { void applyShoppingPlan(); onClose() }}
      confirmLabel="Aplicar cambios"
    >
      {empty && <p className="hint">La compra ya está al día con el menú.</p>}
      {plan.create.length > 0 && (
        <GroupedSection header="Se añade">
          {plan.create.map((i) => <ListRow key={`c-${i.name}-${i.unit}`} title={i.name.charAt(0).toLocaleUpperCase('es-ES') + i.name.slice(1)} subtitle={i.review ? `${amount(i)} · Revisar: ${i.review}` : amount(i)} />)}
        </GroupedSection>
      )}
      {plan.update.length > 0 && (
        <GroupedSection header="Cambia la cantidad">
          {plan.update.map(({ item, patch }) => (
            <ListRow key={`u-${item.id}`} title={item.name} subtitle={`${amount(item)} → ${amount({ qty: patch.qty ?? item.qty, unit: patch.unit ?? item.unit })}${patch.review ? ` · Revisar: ${patch.review}` : ''}`} />
          ))}
        </GroupedSection>
      )}
      {plan.remove.length > 0 && (
        <GroupedSection header="Ya no hace falta">
          {plan.remove.map((i) => <ListRow key={`r-${i.id}`} title={i.name} subtitle={amount(i)} />)}
        </GroupedSection>
      )}
      {!empty && <p className="hint">Lo que añadiste a mano y lo ya comprado no cambia.</p>}
    </Sheet>
  )
}

function NewItemSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState('')
  const [qty, setQty] = useState('')
  const [unit, setUnit] = useState<Unit>('ud')
  const [error, setError] = useState<{ field: 'name' | 'qty'; text: string } | null>(null)

  const close = () => { setName(''); setQty(''); setUnit('ud'); setError(null); onClose() }
  const add = () => {
    if (!name.trim()) { setError({ field: 'name', text: 'Escribe qué hay que comprar.' }); document.getElementById('ni-name')?.focus(); return }
    const qtyNum = parseFloat(qty.replace(',', '.'))
    if (isNaN(qtyNum) || qtyNum <= 0) { setError({ field: 'qty', text: 'Escribe una cantidad mayor que cero.' }); document.getElementById('ni-qty')?.focus(); return }
    void addShoppingItem({ name: name.trim(), qty: qtyNum, unit })
    close()
  }

  return (
    <Sheet open={open} title="Nuevo artículo" onCancel={close} onConfirm={add} confirmLabel="Añadir">
      <div className="group">
        <FormRow label="Nombre">
          <input id="ni-name" value={name} required autoComplete="off" enterKeyHint="next"
            aria-invalid={error?.field === 'name'} aria-describedby={error?.field === 'name' ? 'ni-err' : undefined}
            onChange={(e) => { setName(e.target.value); setError(null) }} />
        </FormRow>
        <FormRow label="Cantidad">
          <input id="ni-qty" inputMode="decimal" value={qty} required autoComplete="off" enterKeyHint="done"
            aria-invalid={error?.field === 'qty'} aria-describedby={error?.field === 'qty' ? 'ni-err' : undefined}
            onChange={(e) => { setQty(e.target.value); setError(null) }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); add() } }} />
        </FormRow>
        <FormRow label="Unidad">
          <select id="ni-unit" value={unit} onChange={(e) => setUnit(e.target.value as Unit)}>
            {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </FormRow>
      </div>
      {error && <p id="ni-err" className="hint" role="alert">{error.text}</p>}
    </Sheet>
  )
}
