# TASK-013 (V3) · Componentes StatTile, Stepper y BottomActions

Actúas como **agente de frontend**. Crea SOLO estos archivos y añade sus tres líneas `export * from './X/X'` al final de `prototype/src/ui/index.ts`:
- `prototype/src/ui/StatTile/StatTile.tsx` y `StatTile.css`
- `prototype/src/ui/Stepper/Stepper.tsx` y `Stepper.css`
- `prototype/src/ui/BottomActions/BottomActions.tsx` y `BottomActions.css`

No leas otros archivos: el patrón está aquí. **CSS solo con variables** (`var(--accent)`, `var(--accent-fg)`, `var(--surface)`, `var(--fill)`, `var(--fg)`, `var(--muted)`, `var(--line)`, `var(--bg)`, `var(--text)`, `var(--display)`): ningún `#…` ni `rgb(…)`. Todos los controles con foco visible: `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px }`.

## Patrón del proyecto
```tsx
import type { ReactNode } from 'react'
import { Icon, type IconName } from '../Icon/Icon'   // iconos disponibles: cal, list, fork, cart, book, plus, minus, chev, check, close, cloud, pencil, arrow, person, trash, gear, camera
import './StatTile.css'
```

## StatTile
```tsx
export function StatTile({ icon, label, children }: { icon: IconName; label: string; children: ReactNode })
// <div className="stat"><Icon name={icon} className="stat-ic" /><span className="stat-l">{label}</span><span className="stat-v">{children}</span></div>
export function StatRow({ children }: { children: ReactNode })   // <div className="statrow">
```
CSS: `.statrow { display: grid; grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: 8px; margin: 12px 16px 0 }`. `.stat { display: grid; gap: 2px; padding: 12px; border-radius: 14px; background: var(--surface); border: 1px solid var(--line); min-width: 0 }`. `.stat-ic { width: 20px; height: 20px; color: var(--accent); fill: none; stroke: currentColor; stroke-width: 1.8 }`. `.stat-l { font-size: 13px; color: var(--muted) }`. `.stat-v { font: 600 17px var(--text); color: var(--fg); overflow-wrap: anywhere }`.

## Stepper
```tsx
export function Stepper({ value, min = 1, max = 99, onChange, label, unit }: { value: number; min?: number; max?: number; onChange: (v: number) => void; label: string; unit?: string })
```
```tsx
<div className="stp" role="group" aria-label={label}>
  <button type="button" aria-label={`Menos ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)}><Icon name="minus" /></button>
  <span className="stp-v" aria-live="polite">{value}{unit ? ` ${unit}` : ''}</span>
  <button type="button" aria-label={`Más ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)}><Icon name="plus" /></button>
</div>
```
CSS: `.stp { display: inline-flex; align-items: center; gap: 4px }`. Botones: 44 × 44 px, `border-radius: 999px; border: 0; background: var(--fill); color: var(--fg)`; su svg 18 px con trazo. `:disabled { opacity: .4 }`. `.stp-v { min-width: 3ch; text-align: center; font: 600 17px var(--text); font-variant-numeric: tabular-nums }`.

## BottomActions
```tsx
export function BottomActions({ secondary, primary }: { secondary?: { label: string; onClick: () => void }; primary: { label: string; onClick: () => void; disabled?: boolean } })
// <div className="bactions">{secondary && <button type="button" className="bact bact-2" …>}<button type="button" className="bact bact-1" disabled={primary.disabled} …></div>
```
CSS: `.bactions { position: sticky; bottom: 0; display: flex; gap: 12px; padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); background: var(--bg); border-top: 1px solid var(--line); z-index: 2 }`. `.bact { flex: 1; min-height: 50px; border-radius: 999px; font: 600 17px var(--text); padding: 0 20px }`. `.bact-1 { background: var(--accent); color: var(--accent-fg); border: 0 }`. `.bact-2 { background: transparent; color: var(--fg); border: 1.5px solid var(--fg) }`. `.bact:disabled { opacity: .45 }`. Si solo hay principal, ocupa todo el ancho (ya ocurre con `flex: 1`).

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): tipos con `npm --prefix prototype run build 2>&1 | tail -20`. Repite hasta que compile.
