# TASK-013 (S2) · Modo súper en la pantalla Compra (REQ-20, AC-20)

Actúas como **agente de frontend**. Modifica SOLO la función `CompraScreen` de `prototype/src/screens/CompraScreen.tsx` (no toques `PlanSheet` ni `NewItemSheet` ni `amount`) y añade reglas al final de `prototype/src/screens/CompraScreen.css`. Lee solo las líneas 1-100 de `CompraScreen.tsx`.

## Lo que ya existe
```ts
// '../core/aisles': groupByAisle(items) → { aisle; label; items }[]   (en orden de pasillo; dentro, primero lo no comprado)
// '../ui': ChipBar, Chip, GroupedSection, ...
```

## Cambios
1. Estado `const [byAisle, setByAisle] = useState(() => { try { return localStorage.getItem('compra-pasillos') === '1' } catch { return false } })`. Al cambiar, guarda `'1'` o `'0'` en `localStorage` dentro de `try/catch`.
2. Debajo del `Banner` (o de la cabecera si no hay banner), si hay artículos: `<ChipBar label="Modo de lista"><Chip label="Por pasillos" selected={byAisle} onToggle={() => setByAisle((v) => !v)} /></ChipBar>`.
3. **Si `byAisle`**: en lugar de la sección «Por comprar», pinta una `GroupedSection` por cada grupo de `groupByAisle(porComprar)` con `header={label}` y sus filas con `itemRow`. Debajo, sin cambios, lo comprado con «Mostrar/Ocultar comprado».
4. **Pantalla encendida en modo súper**: si `byAisle` y hay algo por comprar, en un `useEffect` pide `navigator.wakeLock.request('screen')` si existe (en `try/catch`), vuelve a pedirlo con `visibilitychange` cuando la página vuelva a ser visible, y suéltalo al desmontar o al desactivar el modo (usa una variable `cancelled` para soltarlo si llega tarde). Si no hay soporte, no pasa nada.
5. Si `byAisle`, muestra debajo del chip `<p className="hint">La pantalla se mantiene encendida mientras compras.</p>` solo cuando `'wakeLock' in navigator`.

## CSS (al final de `CompraScreen.css`, solo variables)
```css
.screen-compra .chipbar{margin-top:4px}
```
(si la pantalla no tiene esa clase, omite esta regla: no hace falta CSS nuevo).

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run lint 2>&1 | tail -20`.
