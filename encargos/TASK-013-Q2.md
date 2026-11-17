# TASK-013 (Q2) · Objetivos táctiles de 44 px en casillas y raciones

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/ui/ListRow/ListRow.css` (líneas 15-19) y `prototype/src/screens/RecetasScreen.css` (línea 2). No leas otros archivos.

La prueba `e2e/responsive.spec.ts` encontró que la casilla redonda de las listas (`.circle`) mide 24 × 24 px y que los botones de raciones miden 32 × 32 px. El mínimo es 44 × 44. Se mantiene el **aspecto** (círculo de 24 px) y se agranda la **zona pulsable**.

## 1. `ListRow.css`: sustituye las líneas 15 a 19 por exactamente esto
```css
.circle{position:relative;width:44px;height:44px;margin:-10px;border:0;border-radius:50%;display:grid;place-items:center;flex:none;background:none;padding:0;color:inherit;transition:transform .3s cubic-bezier(.34,1.56,.64,1)}
.circle::before{content:"";position:absolute;inset:10px;border-radius:50%;border:1.5px solid var(--control);transition:background-color .2s,border-color .2s}
.circle:active{transform:scale(.85)}
.circle svg{position:relative;width:14px;height:14px;stroke-width:3;opacity:0}
.done .circle{color:var(--accent-fg)}
.done .circle::before{background:var(--accent);border-color:var(--accent)}
.done .circle svg{opacity:1;animation:pop .45s cubic-bezier(.34,1.56,.64,1)}
```
(El margen de −10 px hace que la fila conserve su altura y su alineación: el círculo visible sigue en el mismo sitio.)

Si en `ListRow.css` existe una regla `.circle:focus-visible`, cámbiala para que el contorno se dibuje en el círculo: `.circle:focus-visible{outline:none}.circle:focus-visible::before{outline:2px solid var(--accent);outline-offset:2px}`. Si no existe, añádela.

## 2. `RecetasScreen.css`: borra la línea 2 (`.stepper .icon-btn{width:32px;height:32px}`)
Los botones de icono ya miden 44 px por defecto.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run e2e -- e2e/responsive.spec.ts --project=chromium --reporter=line 2>&1 | tail -40`. Copia en tu respuesta final cuántas pruebas fallan y por qué.
