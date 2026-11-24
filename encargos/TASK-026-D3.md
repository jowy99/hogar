# TASK-026 (D3) · Hoy › Semana: una fila por día en pantallas anchas
FILES: prototype/src/screens/HoyScreen.css prototype/src/screens/HoyScreen.tsx
E2E: #hoy|turnos|escritorio|teclado|responsive
COMMIT: feat(hoy): semana en pantallas anchas con una fila por día
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md`. El diseño está decidido: aplícalo tal cual, no lo interpretes. Archivos: solo los de FILES.

## 1. `HoyScreen.tsx`, función `Week`
Dentro de `.wk-col`, envuelve los tres bloques `.wk-events`, `.wk-tasks` y `.wk-turns` en un único `<div className="wk-items">`, que solo se pinta si hay eventos, tareas o turnos. `.wk-empty` sigue fuera. Si el día no tiene comidas pero sí otras cosas, pinta `<p className="wk-nomeals">Sin comidas</p>` en el lugar de `.wk-meals`. No cambies nada más (arrastre, nombres accesibles, filas).

## 2. `HoyScreen.css`
Sustituye el bloque `@media (min-width:700px){ .wk-bar… }` por este, exactamente:
```css
.wk-nomeals{display:none}
@media (max-width:379px){.wk-meals{grid-template-columns:minmax(0,1fr)}}
/* Ancho: una fila por día. Fecha, comidas y, a la derecha, eventos y tareas. */
@media (min-width:700px){
  .wk-bar{display:none}
  .wk-cols{gap:var(--sp-3);margin-top:var(--sp-4)}
  .wk-col{display:grid;grid-template-columns:104px minmax(0,220px) minmax(0,1fr);align-items:start;padding:var(--sp-2) 0}
  .wk-col-head{grid-column:1;padding:var(--sp-4) 0 var(--sp-4) var(--sp-5)}
  .wk-meals,.wk-nomeals{grid-column:2;grid-row:1}
  .wk-meals{grid-template-columns:minmax(0,1fr);gap:var(--sp-2);padding:var(--sp-2) var(--sp-3)}
  .wk-nomeals{display:block;margin:0;padding:var(--sp-4) var(--sp-5);font-size:14px;color:var(--muted)}
  .wk-items,.wk-empty{grid-column:3;grid-row:1}
  .wk-empty{padding:var(--sp-4) var(--sp-5)}
  .wk-col .wk-items > *{border-top:0}
  .wk-col .row .front::after{display:none}
}
@media (min-width:1100px){
  .wk-col{grid-template-columns:148px minmax(0,280px) minmax(0,1fr)}
  .wk-items{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:var(--sp-4);padding-right:var(--sp-3)}
  .wk-items > *{display:contents}
}
```

## 3. Comprueba
Capturas `semana portatil lavanda claro` y `semana mini lavanda claro`: sin SOLAPADO, APRETADO ni RECORTADO. En `portatil`, cada día es una banda: fecha a la izquierda, comida encima de cena, y tareas en dos columnas. Abre solo esas dos. Termina con `ESTADO: HECHO`.
