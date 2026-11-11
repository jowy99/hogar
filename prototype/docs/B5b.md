# B5b · Componentes con las clases de `src/styles/ios.css`

`src/styles/ios.css` ya existe y es la ÚNICA fuente de estilos. Reescribe los componentes de `src/ui/` para que generen exactamente este HTML y estas clases. **Prohibido `style={{...}}`** salvo `transform` dinámico del deslizamiento y la posición calculada del menú contextual. No edites `ios.css` ni `src/core`.

Iconos: crea `src/ui/icons.tsx` con `<Icon name="cal|list|fork|cart|book|plus|chev|check|cloud|pencil|arrow|person|trash|close|gear" className?>` que pinte `<svg viewBox="0 0 24 24" aria-hidden="true">` con los `path` del objeto `I4` de la maqueta (`../reviews/direcciones/direcciones-visuales.html`, busca `const I4=`). `close` = `<path d="M6 6l12 12M18 6L6 18"/>`; `gear` = `<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>`.

## Marcado por componente

- **LargeTitleHeader** `{eyebrow?, title, subtitle?, actions?, scrollRef?}`
  ```html
  <div class="ios-top [scrolled]"><div class="ios-nav"><span></span><span class="ctitle" aria-hidden="true">{title}</span><span class="acts">{actions}</span></div></div>
  <div class="large"><div class="eyebrow">{eyebrow}</div><h2>{title}</h2><span class="sub">{subtitle}</span></div>
  ```
  `scrolled` cuando `window.scrollY > 40` (listener pasivo en `window`).
- **IconButton** `{icon, label, onClick, variant?:'accent'}` → `<button class="icon-btn" aria-label>` + Icon.
- **SegmentedControl** `{options:{value,label}[], value, onChange, label}` → `<div class="segctl" role="group" aria-label><button aria-pressed>…`.
- **GroupedSection** `{header?, today?, children}` → `<h3 class="ghead [today]">{header}</h3><div class="group">{children}</div>`.
- **ListRow** `{title, subtitle?, leading?, trailing?, checked?, onCheck?, swipeActions?, menuItems?, onClick?, link?}`
  ```html
  <div class="row [task] [done] [sw] [link]">
    <div class="back" aria-hidden="true"><button class="sw-ok" tabindex="-1">Hecho</button><button class="sw-del" tabindex="-1">Borrar</button></div>
    <div class="front [pressed]"> {CheckCircle si onCheck} | {leading} <span class="t">{title}<span class="sub">{subtitle}</span></span> {trailing} {link ? <Icon name="chev" className="chev"/>} </div>
  </div>
  ```
  `.back` solo si hay `swipeActions`; añade la clase `sw` mientras `dx < 0` (si no, `.back` está oculto por CSS). Lógica de puntero idéntica a `wireRows4` de la maqueta: umbral −60 px, abre a −84·n px, pulsación larga 480 ms cancelada si se mueve > 6 px, `contextmenu` (clic derecho) abre el menú. `swipeActions[i].tone: 'ok'|'del'` → clase `sw-ok`/`sw-del` (quita la prop `color`).
- **CheckCircle** `{checked, onChange, label}` → `<button class="circle" aria-pressed aria-label><Icon name="check"/></button>` (el estado visual sale de `.done` en la fila).
- **Avatar** `{initial, label}` → `<span class="av" aria-label>`.
- **TabBar** `{items:{id,label,icon}[], value, onChange}` → `<div class="tab4"><nav aria-label="Secciones"><button aria-current="page"?>{Icon}{label}</button>…</nav></div>`. Oculta con CSS no; en ≥ 900 px se usará `Sidebar`.
- **Sidebar** `{items, value, onChange, footer}` → `<aside class="side"><p class="sh">Hogar Ana</p><button class="sitem" aria-current>…</button><div class="side-sync" role="status">{footer}</div></aside>`.
- **Sheet** `{open, title, onCancel, onConfirm, confirmLabel, children}` → siempre montado:
  `<div class="sheet-bg [open]" onClick=cancel></div><div class="sheet [open]" role="dialog" aria-modal="true" aria-labelledby inert={!open}><div class="grab"></div><div class="sheet-h"><IconButton close "Cancelar"/><h3 id>{title}</h3><IconButton check confirmLabel/></div>{children}</div>`. Escape cierra, foco al primer input al abrir y vuelve al disparador al cerrar.
- **FormRow** `{label, children}` → `<label class="frow"><span>{label}</span>{children}</label>`; para inputs sin etiqueta visible usa `<span class="vh">`.
- **ContextMenu** `{open, anchorRect, rowNode, items:{label,icon,danger?,onSelect}[], onClose}` → `<div class="ctx open"><div class="ctx-bg" onClick=close></div><div class="ctx-card" style={left,top,width}>{copia de la fila}</div><div class="ctx-menu" role="menu" style={left,top}><button role="menuitem" class="[danger] [sep]">{label}<Icon/></button>…</div></div>`. Posición como `openCtx` de la maqueta (debajo si cabe, si no encima). Flechas ↑↓, Escape.
- **MealCard** `{title, meta, photoUrl?, pending?, onClick}` → `<button class="group meal4"><div class="photo">{img}</div><div class="mbody"><span class="mt">…</span><span class="sub">{meta}{pending && <Icon name="cloud" className="tiny"/>}</span></div></button>`.
- **EventRow** `{title, subtitle}` → fila `link` con `<span class="evbar" aria-hidden="true"></span>` como leading.

## Demo
Reescribe `src/screens/Demo.tsx` para que reproduzca la vista «Hoy» de la maqueta d4 con los fixtures de `src/core/fixtures.ts` (sin guardar nada): LargeTitleHeader (eyebrow «Miércoles, 11 de noviembre», título «Hoy», subtítulo «Hogar Ana · Sin conexión», acción ＋ que abre la Sheet «Nueva tarea»), SegmentedControl Hoy/Semana, secciones Cena/Agenda/Tareas, TabBar. Envuélvelo en `<div class="app">`.

Termina con `npm run check` en verde y entrada en `docs/PROGRESO.md`.
