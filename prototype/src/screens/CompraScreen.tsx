import { useState } from 'react'
import { EmptyState, FormRow, GroupedSection, IconButton, LargeTitleHeader, ListRow, Sheet, TextButton } from '../ui/components'
import { useStore, addShoppingItem, deleteShoppingItem, togglePurchased } from '../state/store'

type Unit = 'ud' | 'g' | 'kg' | 'ml' | 'l'

const UNITS: Unit[] = ['ud', 'g', 'kg', 'ml', 'l']

export function CompraScreen() {
  const s = useStore()
  const [sheet, setSheet] = useState(false)
  const [showPurchased, setShowPurchased] = useState(false)
  const [name, setName] = useState('')
  const [qty, setQty] = useState('')
  const [unit, setUnit] = useState<Unit>('ud')
  const [error, setError] = useState('')

  const porComprar = s.shopping.filter((i) => !i.purchased)
  const comprado = s.shopping.filter((i) => i.purchased)

  const handleAdd = () => {
    if (!name.trim()) { setError('El nombre es obligatorio.'); return }
    const qtyNum = parseFloat(qty)
    if (isNaN(qtyNum) || qtyNum <= 0) { setError('Cantidad no válida.') }
    else {
      setError('')
      addShoppingItem({ name: name.trim(), qty: qtyNum, unit: String(unit) })
      setName('')
      setQty('')
      setUnit('ud')
      setSheet(false)
    }
  }

  return (
    <>
      <LargeTitleHeader
        title="Compra"
        subtitle={`${porComprar.length} por comprar`}
        actions={
          porComprar.length > 0
            ? <IconButton icon="plus" label="Nuevo artículo" onClick={() => setSheet(true)} />
            : undefined
        }
      />

      {porComprar.length > 0 ? (
        <GroupedSection header="Por comprar">
          {porComprar.map((item) => (
            <ListRow
              key={item.id}
              title={item.name}
              subtitle={`${item.qty} ${item.unit}`}
              checked={item.purchased}
              onCheck={() => void togglePurchased(item)}
              swipeActions={[
                { label: 'Borrar', tone: 'del', onSelect: () => void deleteShoppingItem(item) },
              ]}
              menuItems={[
                { label: 'Borrar', icon: 'trash', danger: true, onSelect: () => void deleteShoppingItem(item) },
              ]}
            />
          ))}
        </GroupedSection>
      ) : <EmptyState text="Lista vacía." />}

      {showPurchased && comprado.length > 0 && (
        <GroupedSection header="Comprado">
          {comprado.map((item) => (
            <ListRow
              key={item.id}
              title={item.name}
              subtitle={`${item.qty} ${item.unit}`}
              checked
              swipeActions={[
                { label: 'Deshacer', tone: 'ok', onSelect: () => void togglePurchased(item) },
                { label: 'Borrar', tone: 'del', onSelect: () => void deleteShoppingItem(item) },
              ]}
              menuItems={[
                { label: 'Deshacer', icon: 'check', onSelect: () => void togglePurchased(item) },
                { label: 'Borrar', icon: 'trash', danger: true, onSelect: () => void deleteShoppingItem(item) },
              ]}
            />
          ))}
        </GroupedSection>
      )}

      {comprado.length > 0 && (
        <TextButton onClick={() => setShowPurchased((v) => !v)}>
          {showPurchased ? `Ocultar comprado (${comprado.length})` : `Mostrar comprado (${comprado.length})`}
        </TextButton>
      )}

      <Sheet
        open={sheet}
        title="Nuevo artículo"
        onCancel={() => { setSheet(false); setError('') }}
        onConfirm={handleAdd}
        confirmLabel="Añadir"
      >
        <FormRow label="Nombre">
          <input
            className="text"
            type="text"
            placeholder="Ej: Leche"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="Nombre del artículo"
          />
        </FormRow>
        <FormRow label="Cantidad">
          <input
            className="text"
            type="number"
            min="0"
            step="any"
            placeholder="Ej: 2"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            aria-label="Cantidad"
          />
        </FormRow>
        <FormRow label="Unidad">
          <select
            className="text"
            value={unit}
            onChange={(e) => setUnit(e.target.value as Unit)}
            aria-label="Unidad de medida"
          >
            {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </FormRow>
        {error && <p style={{ color: 'var(--color-del)', margin: '8px 0 0 0' }}>{error}</p>}
      </Sheet>
    </>
  )
}
