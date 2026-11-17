# TASK-014 (U1) · Marcas de color por área y columnas en escritorio (Tareas, Compra, Ajustes, Rutinas)

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/screens/TareasScreen.tsx`, `CompraScreen.tsx` (solo la función `CompraScreen`), `AjustesScreen.tsx`, `RutinasView.tsx` y crea `prototype/src/screens/columns.css`. No leas otros archivos.

## Lo que ya existe (patrón de la pantalla Hoy)
- `GroupedSection` acepta ahora la prop `area`: `'hoy' | 'tareas' | 'menu' | 'compra' | 'agenda' | 'recetas' | 'ajustes'`. Pinta un cuadradito del color del área junto a la cabecera.
- Las secciones ya se separan solas (`.gsec` tiene su margen superior). **No** añadas márgenes ni `<br>`.

## 1. Áreas (añadir la prop `area` a cada `GroupedSection`)
- `TareasScreen.tsx`: todas con `area="tareas"`.
- `CompraScreen.tsx` (función `CompraScreen`): todas con `area="compra"`. **No** toques `PlanSheet` ni `NewItemSheet`.
- `RutinasView.tsx`: todas con `area="tareas"`.
- `AjustesScreen.tsx`: «Comensales» con `area="menu"`; el resto con `area="ajustes"`.

## 2. Columnas en escritorio
Crea `prototype/src/screens/columns.css` con exactamente:
```css
/* Escritorio: las secciones de una lista larga se reparten en columnas en lugar de una tira estrecha. */
@media (min-width:1100px){
  .cols{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));column-gap:var(--sp-6);align-items:start}
  .cols-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:var(--sp-6);align-items:start}
}
```
e impórtalo (`import './columns.css'`) en los cuatro archivos.
- `TareasScreen.tsx`: en la vista «Pendientes», envuelve el `s.members.map(...)` en `<div className="cols">…</div>`.
- `CompraScreen.tsx`: cuando `byAisle` es verdadero, envuelve el `groupByAisle(porComprar).map(...)` en `<div className="cols">…</div>`.
- `RutinasView.tsx`: envuelve el bucle de días (`GroupedSection key={d}`) en `<div className="cols">…</div>`.
- `AjustesScreen.tsx`: envuelve **todas** las `GroupedSection` del final de la pantalla (Comensales, App, Almacenamiento, Sincronización, Datos) en `<div className="cols-2">…</div>`.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run lint 2>&1 | tail -20`.
