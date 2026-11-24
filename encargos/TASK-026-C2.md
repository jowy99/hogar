# TASK-026 (C2) · Compra: formulario de artículo con dibujo, cantidad y unidad
FILES: prototype/src/screens/CompraScreen.tsx prototype/src/screens/CompraScreen.css prototype/src/ui/Product/Product.tsx
E2E: [Cc]ompra|#compra|súper|#hoy
COMMIT: feat(compra): formulario de artículo con dibujo y cantidad a un toque
PATCH:
PRE:

El usuario rechaza el formulario actual: soso, selector enorme, cantidad a la derecha. Diseño cerrado, cópialo. No leas `REGLAS-UI.md`, sin git ni documentos. Si una prueba falla, corrige el código, nunca la aserción.
1. `Product.tsx`: la función pasa a `export function Product({ name, fallback = null }: { name: string; fallback?: ReactNode })` y devuelve `art ? <svg …>{art}</svg> : fallback`. Importa `type ReactNode`.
2. `CompraScreen.tsx`, lista: el `leading` (dos ramas iguales) pasa a `<span className="product-circle" aria-hidden="true"><Product name={item.name} fallback={productInitial(item)} /></span>`. Importa `Product` y `Icon` de `../ui` si faltan.
3. `NewItemSheet`: conserva estados, `close`, `add`, textos de error y el `<p role="status">`. Cambia el contenido de la hoja por:
```tsx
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
```
   Junto a `UNITS`: `const UNIT_LABEL: Record<Unit, string> = { ud: 'Unidad', g: 'g', kg: 'kg', ml: 'ml', l: 'litro' }`, `const START: Record<Unit, string> = { ud: '1', g: '250', kg: '1', ml: '250', l: '1' }`, `const STEP: Record<Unit, number> = { ud: 1, g: 50, kg: 0.5, ml: 50, l: 0.5 }`. Dentro del componente: `const amount = parseFloat(qty.replace(',', '.')) || 0` y `const show = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',')`. Quita los imports que sobren (`FormRow`…). Si `Unit` tiene más valores que `UNITS`, usa `Partial` o añade solo los de `UNITS` con un tipo propio.
4. `CompraScreen.css`: borra `.ni-added` y añade:
```css
/* Nuevo artículo */
.ni{display:grid;gap:var(--sp-5);padding:0 var(--sp-4)}
.ni-head{display:grid;grid-template-columns:72px minmax(0,1fr);gap:var(--sp-4);align-items:center}
.ni-art{display:grid;place-items:center;width:72px;height:72px;border-radius:var(--radius-sm);background:var(--surface);box-shadow:inset 0 0 0 1px var(--line);color:var(--muted)}
.ni-art .product{width:48px;height:48px}
.ni-art > svg:not(.product){width:30px;height:30px}
.ni-name{display:grid;gap:2px;min-width:0}
.ni-name > span,.ni-label{font-size:14px;color:var(--muted)}
.ni-name input{width:100%;box-sizing:border-box;min-height:48px;padding:0;border:0;border-bottom:2px solid var(--control);border-radius:0;background:none;color:var(--fg);font:650 21px var(--text);outline:0}
.ni-name input::placeholder{color:var(--muted);font-weight:400}
.ni-name input:focus-visible{border-color:var(--accent);box-shadow:0 1px 0 var(--accent)}
.ni-qtyrow{display:flex;align-items:center;justify-content:space-between;gap:var(--sp-4)}
.ni-qty{display:grid;grid-template-columns:48px minmax(64px,96px) 48px;align-items:center;border-radius:999px;background:var(--surface);box-shadow:inset 0 0 0 1px var(--line)}
.ni-qty button{display:grid;place-items:center;width:48px;height:48px;padding:0;border:0;border-radius:50%;background:none;color:var(--accent)}
.ni-qty button:disabled{color:var(--muted);opacity:.5}
.ni-qty button svg{width:20px;height:20px;stroke-width:2.2}
.ni-qty input{width:100%;min-width:0;min-height:48px;padding:0;border:0;background:none;color:var(--fg);font:700 20px var(--text);text-align:center;font-variant-numeric:tabular-nums;outline:0;border-radius:10px}
.ni-qty :is(button,input):focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.ni-units{display:grid;grid-template-columns:1.5fr repeat(3,1fr) 1.2fr;gap:3px;padding:3px;border-radius:999px;background:var(--fill)}
.ni-units button{min-width:0;min-height:44px;padding:0 4px;border:0;border-radius:999px;background:none;color:var(--fg);font:600 15px var(--text)}
.ni-units button[aria-pressed="true"]{background:var(--seg-lens);color:var(--accent);box-shadow:0 1px 3px rgb(0 0 0/.16)}
.ni-units button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.ni .form-error{margin:0}
.ni-list{display:flex;flex-wrap:wrap;gap:var(--sp-2);margin:0;padding:var(--sp-4) 0 0;border-top:1px solid var(--line);list-style:none}
.ni-list li{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 12px 0 8px;border-radius:999px;background:var(--fill);font-size:14px;font-weight:600;overflow-wrap:anywhere}
.ni-list svg{width:22px;height:22px}
.product-circle .product{width:24px;height:24px}
```
Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 4 líneas y la última debe ser exactamente:
ESTADO: HECHO
