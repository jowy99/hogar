# TASK-026 (E1) · Compra en dos zonas y sin reglas globales
FILES: prototype/src/screens/CompraScreen.tsx prototype/src/screens/CompraScreen.css prototype/src/screens/columns.css
E2E: #compra|[Cc]ompra|súper|#tareas|Tareas: arrastrar|persistencia sin red
COMMIT: fix(compra): zonas alineadas y sin estilos que afecten a otras pantallas
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md`. El diseño está decidido: aplícalo tal cual, no lo interpretes ni amplíes. Archivos: solo los de FILES. No cambies lógica ni nombres accesibles. Máximo 15 minutos y 3 imágenes. Capturas al final: `compra movil lavanda claro`, `compra portatil lavanda claro`, `tareas portatil lavanda claro`. Sin SOLAPADO, APRETADO, RECORTADO, DESBORDE ni TÁCTIL. Termina con `ESTADO: HECHO`.

1. `CompraScreen.css` define `.sub`, `.cols`, `.hint` y `.form-error` sueltos y rompe otras pantallas (por eso Tareas sale en columnas estrechas). Borra `.cols`, `.sub` y `.form-error`, y deja `.hint` como `.compra-body .hint`.
2. `columns.css`: en `.cols`, cambia `minmax(360px,1fr)` por `minmax(min(300px,100%),1fr)`.
3. `CompraScreen.tsx`: dentro de `.compra-body`, envuelve resumen y aviso en `<div className="compra-side">` (primero en el DOM) y todo lo demás (lista, vacío, botón «Mostrar comprado» y comprado) en `<div className="compra-main">`.
4. `CompraScreen.css`: sustituye las reglas de `.compra-body` por:
```css
.compra-body{display:grid;gap:var(--sp-6);padding:0 var(--gutter) var(--sp-6);margin-top:var(--sp-4)}
.compra-side,.compra-main{--gutter:0px;min-width:0}
.compra-side{display:grid;gap:var(--sp-3);align-content:start}
@media (min-width:900px){
  .compra-body{grid-template-columns:minmax(0,1fr) 320px;align-items:start}
  .compra-main{grid-column:1;grid-row:1}
  .compra-side{grid-column:2;grid-row:1}
}
```
5. Borra los márgenes laterales añadidos a `.compra-body .gsec > .ghead` y `> .group`, y el margen superior que sobre encima de «Por comprar»: cabecera y lista miden lo mismo que las tarjetas.
6. Resumen: «5» y «por comprar» juntos a la izquierda, «Pasillos» pegado a la derecha (`margin-left:auto`).
