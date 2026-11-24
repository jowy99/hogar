import { useEffect, useState } from 'react'
import { EmptyState, GroupedSection, LargeTitleHeader, ListRow, Product, Sheet, TextButton, HeaderButton, Icon } from '../ui'
import './columns.css'
import { formatAmount } from '../core/amount'
import { useStore, addShoppingItem, applyShoppingPlan, deleteShoppingItem, shoppingPlanOf, togglePurchased, updateShoppingItem, updateShoppingItems } from '../state/store'
import { aisleOf, groupByAisle } from '../core/aisles'
import { sortShopping, reorder } from '../core/shoppingOrder'
import { useDragZone } from '../ui/drag/useDragZone'
import type { ShoppingItem } from '../core/model'
import './CompraScreen.css'

type Unit = 'ud' | 'g' | 'kg' | 'ml' | 'l'
const UNITS: Unit[] = ['ud', 'g', 'kg', 'ml', 'l']
const UNIT_LABEL: Record<Unit, string> = { ud: 'Unidad', g: 'g', kg: 'kg', ml: 'ml', l: 'litro' }
const START: Record<Unit, string> = { ud: '1', g: '250', kg: '1', ml: '250', l: '1' }
const STEP: Record<Unit, number> = { ud: 1, g: 50, kg: 0.5, ml: 50, l: 0.5 }

const cuenta = (n: number, uno: string, varios: string) => (n > 0 ? `${n} ${n === 1 ? uno : varios}` : '')

/** «Según el menú: 18 para añadir (Arroz, Pollo, Tomate…), 4 cambian de cantidad y 2 ya no hacen falta.» */
function planSummary(plan: ReturnType<typeof shoppingPlanOf>): string {
  const cap = (t: string) => t.charAt(0).toLocaleUpperCase('es-ES') + t.slice(1)
  const unique = [...new Set(plan.create.map((i) => cap(i.name)))]
  const names = unique.slice(0, 3).join(', ')
  const add = cuenta(plan.create.length, 'para añadir', 'para añadir')
  const parts = [
    add && `${add} (${names}${unique.length > 3 ? '…' : ''})`,
    cuenta(plan.update.length, 'cambia de cantidad', 'cambian de cantidad'),
    cuenta(plan.remove.length, 'ya no hace falta', 'ya no hacen falta'),
  ].filter(Boolean)
  return `Según el menú: ${new Intl.ListFormat('es', { type: 'conjunction' }).format(parts as string[])}.`
}

function productInitial(item: ShoppingItem): string {
  return item.name.trim().charAt(0).toLocaleUpperCase('es-ES')
}

export function CompraScreen() {
  const s = useStore()
  const [showPurchased, setShowPurchased] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [planOpen, setPlanOpen] = useState(false)
  const [byAisle, setByAisle] = useState(() => { try { return localStorage.getItem('compra-pasillos') === '1' } catch { return false } })

  const porComprar = sortShopping(s.shopping.filter((i) => !i.purchased))
  const comprado = s.shopping.filter((i) => i.purchased)
  const total = porComprar.length + comprado.length
  const comprados = comprado.length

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

  const zone = useDragZone<HTMLDivElement>(({ type, id, target, before }) => {
    if (type !== 'item') return
    const dragged = porComprar.find((i) => i.id === id)
    // Soltar sobre un pasillo
    if (target.startsWith('aisle:')) {
      const aisle = target.slice(6) as ShoppingItem['aisle']
      if (dragged && aisle !== (dragged.aisle ?? aisleOf(dragged.name))) {
        void updateShoppingItem(dragged, { aisle })
      }
      return
    }
    // Soltar sobre otro artículo
    const targetItem = porComprar.find((i) => i.id === target)
    if (!targetItem || !dragged) return
    const changes = reorder(porComprar, id, target, before)
    if (!changes.length) return
    // Por pasillos, soltar sobre un artículo de otro pasillo también lo cambia de pasillo.
    const aisle = (i: ShoppingItem) => i.aisle ?? aisleOf(i.name)
    const targetAisle = byAisle && aisle(targetItem) !== aisle(dragged) ? aisle(targetItem) : undefined
    void updateShoppingItems(changes.map((c) => ({ item: c.item, patch: { position: c.position, ...(targetAisle && c.item.id === id ? { aisle: targetAisle } : {}) } })))
  }, porComprar.length > 1)

  const menuBadge = (item: ShoppingItem): React.ReactNode => {
    if (item.source === 'menu') return <span className="badge-menu">Del menú</span>
    return null
  }

  const itemRow = (item: ShoppingItem, index: number) => {
    const menu: { label: string; icon: 'check' | 'trash' | 'chev'; danger?: boolean; onSelect: () => void }[] = []
    if (item.purchased) {
      menu.push({ label: 'Deshacer', icon: 'check', onSelect: () => void togglePurchased(item) })
      menu.push({ label: 'Borrar', icon: 'trash', danger: true, onSelect: () => void deleteShoppingItem(item) })
    } else {
      if (index > 0) menu.push({ label: 'Subir', icon: 'chev', onSelect: () => { const changes = reorder(porComprar, item.id, porComprar[index - 1].id, true); void updateShoppingItems(changes.map((c) => ({ item: c.item, patch: { position: c.position } }))) } })
      if (index < porComprar.length - 1) menu.push({ label: 'Bajar', icon: 'chev', onSelect: () => { const changes = reorder(porComprar, item.id, porComprar[index + 1].id, false); void updateShoppingItems(changes.map((c) => ({ item: c.item, patch: { position: c.position } }))) } })
      menu.push({ label: 'Borrar', icon: 'trash', danger: true, onSelect: () => void deleteShoppingItem(item) })
    }
    return (
      <ListRow
        key={item.id}
        title={item.name}
        squareCheck
        leading={
          item.purchased
            ? <span className="product-circle" aria-hidden="true"><Product name={item.name} fallback={productInitial(item)} /></span>
            : <span className="product-circle" aria-hidden="true"><Product name={item.name} fallback={productInitial(item)} /></span>
        }
        subtitle={
          item.source === 'menu' || (item.review && !item.purchased) ? (
            <>
              {menuBadge(item)}
              {item.review && !item.purchased && <span className="review">{item.source === 'menu' ? ' · ' : ''}Revisar: {item.review}</span>}
            </>
          ) : undefined
        }
        trailing={<span className="sub">{formatAmount(item)}</span>}
        checked={item.purchased}
        onCheck={() => void togglePurchased(item)}
        drag={item.purchased ? undefined : `item:${item.id}`}
        drop={item.purchased ? undefined : item.id}
        accept={item.purchased ? undefined : 'item'}
        swipeActions={[
          ...(item.purchased ? [{ label: 'Deshacer', tone: 'ok' as const, onSelect: () => void togglePurchased(item) }] : []),
          { label: 'Borrar', tone: 'del' as const, onSelect: () => void deleteShoppingItem(item) },
        ]}
        menuItems={menu}
      />
    )
  }

  return (
    <>
      <LargeTitleHeader
        title="Compra"
        actions={<>
          <HeaderButton label="Desde el menú" hidden={{ before: 'Actualizar' }} onClick={() => setPlanOpen(true)} />
          <HeaderButton label="Añadir" hidden={{ after: 'artículo' }} onClick={() => setSheet(true)} strong />
        </>}
      />

      <div className="compra-body">
        <div className="compra-side">
          <div className="compra-summary">
            <div className="compra-count">
              <span className="count-num">{porComprar.length}</span>
              <span className="count-label">por comprar</span>
              <button
                type="button"
                className={`toggle-aisle ${byAisle ? 'on' : ''}`}
                onClick={() => setByAisle((v) => !v)}
                aria-pressed={byAisle}
                aria-label="Mostrar por pasillos"
              >
                <Icon name="list" />
                <span>Pasillos</span>
              </button>
            </div>
            {total > 0 && (
              <div className="compra-progress" role="progressbar" aria-valuenow={comprados} aria-valuemin={0} aria-valuemax={total} aria-label={`${comprados} de ${total} comprados`}>
                <div className="compra-progress-fill" style={{ width: `${total > 0 ? (comprados / total) * 100 : 0}%` }} />
              </div>
            )}
          </div>

          {planChanges > 0 && (
            <div className="plan-notice" role="note">
              <Icon name="fork" className="plan-notice-icon" aria-hidden="true" />
              <span>{planSummary(plan)}</span>
              <button type="button" className="plan-notice-btn" onClick={() => setPlanOpen(true)}>Revisar la compra prevista</button>
            </div>
          )}
        </div>

        <div className="compra-main">
          {porComprar.length > 0 && (
            <>
              {byAisle && 'wakeLock' in navigator && (
                <p className="hint" role="status">La pantalla se mantiene encendida mientras compras.</p>
              )}
              {byAisle
                ? <div className="cols" ref={zone}>{groupByAisle(porComprar).map((g, i) => <GroupedSection key={g.aisle} header={g.label} area="compra" drop={`aisle:${g.aisle}`} accept="item">{i === 0 && <button type="button" tabIndex={0} className="ask-add" onClick={() => setSheet(true)}><i aria-hidden="true"><Icon name="plus" /></i>Añadir artículo</button>}{g.items.map((item) => itemRow(item, porComprar.indexOf(item)))}</GroupedSection>)}</div>
                : <div className="compra-list" ref={zone}><GroupedSection header="Por comprar" area="compra">{<button type="button" tabIndex={0} className="ask-add" onClick={() => setSheet(true)}><i aria-hidden="true"><Icon name="plus" /></i>Añadir artículo</button>}{porComprar.map((item, i) => itemRow(item, i))}</GroupedSection></div>}
            </>
          )}
          {porComprar.length === 0 && (
            <EmptyState text="No queda nada por comprar." action={<TextButton onClick={() => setSheet(true)}>Añadir artículo</TextButton>} />
          )}

          {comprado.length > 0 && (
            <TextButton onClick={() => setShowPurchased((v) => !v)}>
              {showPurchased ? `Ocultar comprado (${comprado.length})` : `Mostrar comprado (${comprado.length})`}
            </TextButton>
          )}
          {showPurchased && comprado.length > 0 && (
            <div className="compra-list">
              <GroupedSection header="Comprado" area="compra">
                {comprado.map(itemRow)}
              </GroupedSection>
            </div>
          )}
        </div>
      </div>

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
          {plan.create.map((i) => <ListRow key={`c-${i.name}-${i.unit}`} title={i.name.charAt(0).toLocaleUpperCase('es-ES') + i.name.slice(1)} subtitle={i.review ? `${formatAmount(i)} · Revisar: ${i.review}` : formatAmount(i)} />)}
        </GroupedSection>
      )}
      {plan.update.length > 0 && (
        <GroupedSection header="Cambia la cantidad">
          {plan.update.map(({ item, patch }) => (
            <ListRow key={`u-${item.id}`} title={item.name} subtitle={`${formatAmount(item)} → ${formatAmount({ qty: patch.qty ?? item.qty, unit: patch.unit ?? item.unit })}${patch.review ? ` · Revisar: ${patch.review}` : ''}`} />
          ))}
        </GroupedSection>
      )}
      {plan.remove.length > 0 && (
        <GroupedSection header="Ya no hace falta">
          {plan.remove.map((i) => <ListRow key={`r-${i.id}`} title={i.name} subtitle={formatAmount(i)} />)}
        </GroupedSection>
      )}
      {!empty && <p className="hint">Lo que añadiste a mano y lo ya comprado no cambia.</p>}
    </Sheet>
  )
}

export function NewItemSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState('')
  const [qty, setQty] = useState('1')
  const [unit, setUnit] = useState<Unit>('ud')
  const [error, setError] = useState<{ field: 'name' | 'qty'; text: string } | null>(null)
  const [added, setAdded] = useState<string[]>([])

  const amount = parseFloat(qty.replace(',', '.')) || 0
  const show = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',')

  const close = () => { setName(''); setQty('1'); setUnit('ud'); setError(null); setAdded([]); onClose() }
  const add = () => {
    if (!name.trim()) { setError({ field: 'name', text: 'Escribe qué hay que comprar.' }); document.getElementById('ni-name')?.focus(); return }
    const qtyNum = parseFloat(qty.replace(',', '.'))
    if (isNaN(qtyNum) || qtyNum <= 0) { setError({ field: 'qty', text: 'Escribe una cantidad mayor que cero.' }); document.getElementById('ni-qty')?.focus(); return }
    void addShoppingItem({ name: name.trim(), qty: qtyNum, unit })
    setAdded((a) => [...a, name.trim()])
    setName('')
    setQty('1')
    setUnit('ud')
    setError(null)
    document.getElementById('ni-name')?.focus()
  }

  return (
    <Sheet open={open} title="Nuevo artículo" onCancel={close} onConfirm={add} confirmLabel="Añadir">
      <div className="ni">
        <div className="ni-head">
          <span className="ni-art" aria-hidden="true"><Product name={name} fallback={<Icon name="cart" />} /></span>
          <label className="ni-name">
            <span>Nombre</span>
            <input id="ni-name" value={name} required autoComplete="off" enterKeyHint="done" placeholder="Pan, leche, tomates…"
              aria-invalid={error?.field === 'name'} aria-describedby={error?.field === 'name' ? 'ni-err' : undefined}
              onChange={(e) => { setName(e.target.value); setError(null) }}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); add() } }} />
          </label>
        </div>
        <div className="ni-qtyrow">
          <span className="ni-label" id="ni-qty-l">Cantidad</span>
          <div className="ni-qty" role="group" aria-labelledby="ni-qty-l">
            <button type="button" tabIndex={0} aria-label="Quitar" disabled={amount <= STEP[unit]} onClick={() => setQty(show(amount - STEP[unit]))}><Icon name="minus" /></button>
            <input id="ni-qty" inputMode="decimal" value={qty} required autoComplete="off" enterKeyHint="done" aria-label="Cantidad"
              aria-invalid={error?.field === 'qty'} aria-describedby={error?.field === 'qty' ? 'ni-err' : undefined}
              onChange={(e) => { setQty(e.target.value); setError(null) }}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); add() } }} />
            <button type="button" tabIndex={0} aria-label="Poner más" onClick={() => setQty(show(amount + STEP[unit]))}><Icon name="plus" /></button>
          </div>
        </div>
        <div className="ni-units" role="group" aria-label="Unidad">
          {UNITS.map((u) => <button key={u} type="button" tabIndex={0} aria-pressed={u === unit} onClick={() => { if (qty === START[unit]) setQty(START[u]); setUnit(u) }}>{UNIT_LABEL[u]}</button>)}
        </div>
        {error && <p id="ni-err" className="form-error" role="alert">{error.text}</p>}
        {added.length > 0 && <ul className="ni-list" aria-hidden="true">{added.slice(-6).map((a, i) => <li key={`${a}-${i}`}><Product name={a} fallback={<Icon name="check" />} />{a}</li>)}</ul>}
        <p className="vh" role="status">{added.length > 0 && `${added.length === 1 ? '1 añadido' : `${added.length} añadidos`}: ${added.slice(-3).join(', ')}`}</p>
      </div>
    </Sheet>
  )
}
