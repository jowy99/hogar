# TASK-013 (V2) · Componentes Chip, ChipBar y TokenChip

Actúas como **agente de frontend**. Crea SOLO `prototype/src/ui/Chip/Chip.tsx` y `prototype/src/ui/Chip/Chip.css`, y añade la línea `export * from './Chip/Chip'` al final de `prototype/src/ui/index.ts`. No leas otros archivos: el patrón está aquí.

## Patrón del proyecto (así son los demás componentes)
```tsx
import './SegmentedControl.css'
export function SegmentedControl<T extends string>({ options, value, onChange, label }: {...}) {
  return <div className="segctl" role="group" aria-label={label}>…<button type="button" aria-pressed={…} onClick={…}>…</button></div>
}
```
El CSS usa SOLO variables: `var(--accent)`, `var(--accent-fg)`, `var(--surface)`, `var(--fill)`, `var(--fg)`, `var(--muted)`, `var(--line)`, `var(--text)`. **Ningún color suelto** (ni `#fff` ni `rgb(...)`). El icono de cierre ya existe: `import { Icon } from '../Icon/Icon'` y `<Icon name="close" className="tiny" />`; para «+» usa `<Icon name="plus" className="tiny" />`.

## API
```tsx
export function Chip({ label, selected, onToggle }: { label: string; selected: boolean; onToggle: () => void })
// <button type="button" className="chip" aria-pressed={selected}>

export function ChipBar({ label, children }: { label: string; children: React.ReactNode })
// <div className="chipbar" role="group" aria-label={label}>

export function TokenChip({ label, onRemove }: { label: string; onRemove: () => void })
// <span className="token">{label}<button type="button" aria-label={`Quitar ${label}`}><Icon name="close" className="tiny" /></button></span>

export function AddTokenChip({ label = 'Añadir', onClick }: { label?: string; onClick: () => void })
// <button type="button" className="token token-add"><Icon name="plus" className="tiny" />{label}</button>
```

## Estilo (Chip.css)
- `.chip`: píldora (`border-radius: 999px`), `min-height: 44px`, `padding: 0 16px`, `font: 500 15px var(--text)`, fondo `var(--surface)`, borde `1px solid var(--line)`, color `var(--fg)`, `white-space: nowrap`.
- `.chip[aria-pressed="true"]`: fondo `var(--accent)`, color `var(--accent-fg)`, borde del mismo color.
- `.chipbar`: `display: flex; gap: 8px; overflow-x: auto; padding: 4px 16px; scroll-snap-type: x proximity; scrollbar-width: none;` y `.chipbar::-webkit-scrollbar { display: none }`.
- `.token`: `display: inline-flex; align-items: center; gap: 4px; border-radius: 999px; background: var(--fill); color: var(--fg); padding: 0 4px 0 14px; min-height: 36px; font-size: 15px`. Su botón: 36 × 36 px, `border: 0; background: none; border-radius: 999px; color: var(--muted)`. Como el objetivo debe ser de 44 px, ponle `position: relative` y un `::after` con `inset: -4px` invisible.
- `.token-add`: `padding: 0 14px; border: 0; font-weight: 600; color: var(--accent); gap: 6px`.
- Foco: `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px }` en `.chip`, `.token button` y `.token-add`.
- Con `prefers-reduced-motion: no-preference`: `transition: background-color .2s, color .2s` en `.chip`.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): tipos con `npm --prefix prototype run build 2>&1 | tail -20`. Repite hasta que compile.
