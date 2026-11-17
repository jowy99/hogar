# TASK-013 (K2) · Pantalla del modo cocina (REQ-21, AC-21)

Actúas como **agente de frontend**. Crea `prototype/src/screens/CookMode.tsx` y `prototype/src/screens/CookMode.css`. Después haz **un cambio pequeño** en `prototype/src/screens/RecetasScreen.tsx` (punto 6). No leas otros archivos salvo la función `RecipeDetail` de `RecetasScreen.tsx`.

**CSS solo con variables** (`var(--bg)`, `var(--surface)`, `var(--fg)`, `var(--muted)`, `var(--line)`, `var(--accent)`, `var(--accent-fg)`, `var(--tint-bg)`, `var(--display)`, `var(--text)`). Objetivos de 44 px como mínimo, foco visible y `prefers-reduced-motion`.

## Lo que ya existe
```ts
// '../core/cookTimers': stepTimers(step): { minutes; label }[]; formatClock(seconds): string; scaleQty(qty, from, to)
// '../ui': BottomActions({ secondary?, primary }), Icon, IconButton({ icon, label, onClick })
// Recipe = { id; name; servings; minutes; ingredients: { name; qty; unit }[]; steps: string[] }
```

## `CookMode.tsx`
`export function CookMode({ recipe, servings, onClose }: { recipe: Recipe; servings: number; onClose: () => void })`

Es una capa a pantalla completa: `<div className="cook" role="dialog" aria-modal="true" aria-labelledby="cook-t">`.
1. **Cabecera**: `<IconButton icon="close" label="Salir del modo cocina" onClick={onClose} />`, `<h2 id="cook-t">{recipe.name}</h2>` y debajo `Paso {i + 1} de {total}`.
2. **Temporizadores activos** (tira horizontal arriba, solo si hay alguno): estado `timers: { id: string; label: string; endsAt: number }[]`. Un `setInterval` de 1 s (solo mientras haya temporizadores; límpialo en el `return` del efecto) fuerza el refresco. Cada uno muestra `label` y `formatClock((endsAt - Date.now()) / 1000)`; al llegar a 0 muestra «¡Listo!», añade la clase `done` y llama una vez a `navigator.vibrate?.(400)`. Botón «Quitar» (`aria-label={`Quitar temporizador ${label}`}`).
3. **Paso actual** en una tarjeta grande: `<p className="cook-step" aria-live="polite">{recipe.steps[i]}</p>`. Por cada `stepTimers(step)`: botón «Iniciar temporizador ({label})» que añade `{ id: crypto.randomUUID(), label, endsAt: Date.now() + minutes * 60000 }`.
4. **Ingredientes del paso**: debajo, en pequeño, los ingredientes cuyo nombre (en minúsculas) aparece en el texto del paso, con la cantidad escalada `scaleQty(qty, recipe.servings, servings)` y su unidad.
5. **Navegación**: `<BottomActions secondary={i > 0 ? { label: 'Anterior', onClick: () => setI(i - 1) } : undefined} primary={i < total - 1 ? { label: 'Siguiente', onClick: () => setI(i + 1) } : { label: 'Terminar', onClick: onClose }} />`. Teclado: flecha derecha/izquierda cambian de paso; Escape cierra (listener en `window`, limpiado al desmontar).
6. **Pantalla encendida**: en un `useEffect`, si `'wakeLock' in navigator`, pide `navigator.wakeLock.request('screen')` dentro de `try/catch` y libéralo al desmontar. Si no hay soporte, no pasa nada.
7. Al montar, mueve el foco al `h2` (`tabIndex={-1}`); al desmontar, el foco vuelve a quien lo tenía.

## `CookMode.css`
- `.cook{position:fixed;inset:0;z-index:50;display:flex;flex-direction:column;background:var(--bg);color:var(--fg);padding-top:env(safe-area-inset-top)}`
- Cabecera con `display:grid;grid-template-columns:44px minmax(0,1fr);gap:12px;align-items:center;padding:12px 16px`.
- `#cook-t{font:600 22px/1.2 var(--display);margin:0}`.
- `.cook-timers{display:flex;gap:8px;overflow-x:auto;padding:0 16px 8px}`; cada temporizador una píldora con fondo `var(--tint-bg)`, número con `font-variant-numeric:tabular-nums`; `.done` con fondo `var(--accent)` y texto `var(--accent-fg)`.
- `.cook-card{flex:1;overflow-y:auto;margin:8px 16px;padding:20px;border-radius:20px;background:var(--surface);border:1px solid var(--line)}`.
- `.cook-step{font:500 clamp(22px,5.5vw,30px)/1.4 var(--text);margin:0 0 16px;overflow-wrap:anywhere}`.
- Botón de temporizador: píldora de 44 px, fondo `var(--accent)`, texto `var(--accent-fg)`.

## Cambio en `RecetasScreen.tsx`
En `RecipeDetail`: estado `const [cooking, setCooking] = useState(false)`. Al final del JSX, antes del cierre del fragmento:
```tsx
<BottomActions primary={{ label: 'Cocinar', onClick: () => setCooking(true) }} />
{cooking && <CookMode recipe={recipe} servings={servings} onClose={() => setCooking(false)} />}
```
Importa `BottomActions` de `'../ui'` (en el import existente) y `CookMode` de `'./CookMode'`.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run lint 2>&1 | tail -20`.
