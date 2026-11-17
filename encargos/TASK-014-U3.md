# TASK-014 (U3) · Apariencia: elegir tema claro u oscuro y colores de la PWA

Actúas como **agente de frontend**. Modifica SOLO: crea `prototype/public/theme.js`; edita `prototype/index.html`, `prototype/vite.config.ts` (solo las líneas 29-30), `prototype/public/icons/icon.svg` (solo el `fill`) y `prototype/src/screens/AjustesScreen.tsx`. No leas otros archivos.

Los tokens de color ya responden a `data-theme="light"` o `data-theme="dark"` en `<html>`; sin el atributo, siguen al sistema.

## 1. `public/theme.js` (se carga antes de pintar, sin destello)
```js
// Aplica el tema elegido en Ajustes › Apariencia antes de pintar. Sin elección, sigue al sistema.
(function () {
  try {
    var t = localStorage.getItem('tema')
    if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t
  } catch (e) { /* almacenamiento bloqueado: sigue al sistema */ }
})()
```

## 2. `index.html`
- Justo antes de `<title>`, añade `<script src="%BASE_URL%theme.js"></script>` (script normal, sin `type="module"`, para que se ejecute antes de pintar; no uses scripts en línea: la política de seguridad los bloquea).
- Cambia los `theme-color`: claro `#F3EFE6`, oscuro `#121714`.

## 3. `vite.config.ts`
`background_color` y `theme_color` → `'#F3EFE6'`.

## 4. `public/icons/icon.svg`
Cambia `fill="#7A2E5C"` por `fill="#1F5A43"` (verde botella de la nueva paleta).

## 5. `AjustesScreen.tsx`: sección «Apariencia»
- Importa `SegmentedControl` de `'../ui'` (en el import existente) y `useState`.
- Estado inicial: `const [theme, setTheme] = useState<'system' | 'light' | 'dark'>(() => { try { const t = localStorage.getItem('tema'); return t === 'light' || t === 'dark' ? t : 'system' } catch { return 'system' } })`.
- Función `applyTheme(v)`: `setTheme(v)`; si `v === 'system'`, `delete document.documentElement.dataset.theme` y `localStorage.removeItem('tema')`; si no, `document.documentElement.dataset.theme = v` y `localStorage.setItem('tema', v)` (lo de `localStorage` dentro de `try/catch`).
- Justo después de `<LargeTitleHeader … />` y de los avisos de conflicto, añade:
```tsx
<section className="gsec" style={areaStyle('ajustes')}>
  <h3 className="ghead">Apariencia</h3>
  <SegmentedControl label="Tema" value={theme} onChange={applyTheme} options={[{ value: 'system', label: 'Sistema' }, { value: 'light', label: 'Claro' }, { value: 'dark', label: 'Oscuro' }]} />
</section>
```
  (importa también `areaStyle` de `'../ui'`).

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run lint 2>&1 | tail -20`.
