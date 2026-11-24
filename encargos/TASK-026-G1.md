# TASK-026 (G1) · Pantallas grandes: barra lateral y campo arriba
FILES: prototype/src/themes/estilos.css prototype/src/ui/Sidebar/Sidebar.tsx prototype/src/App.tsx prototype/src/App.css prototype/src/screens/Ask.css prototype/src/ui/Scene/Scene.css
E2E: escritorio|responsive|teclado|pedir|aspecto
COMMIT: feat(escritorio): barra lateral y campo para pedir siempre a la vista
PATCH:
PRE:

Aprobado por el usuario: desde 900 px, navegación a la izquierda (como iPad y Mac) y campo «Pide o apunta algo…» arriba. Cópialo. No leas `REGLAS-UI.md`, sin git ni documentos. El móvil no cambia.
1. `App.css`: en `@media (min-width:900px)`, las reglas `.shell{…}` y `.shell > .side{…}` se borran y `.content{…}` queda `.content{width:100%;box-sizing:border-box}`.
2. `estilos.css`: en el primer `@media (min-width:900px)` (el de «barra superior en escritorio»), sustituye TODAS las reglas de `.shell`, `.side`, `.sitem`, `.homecard`, `.content` y su `@media (min-width:1600px)` y `prefers-reduced-transparency` interiores por las de abajo (conserva `.large{…}` y lo que no sea de esas clases). El comentario de encima pasa a `/* ── Común: barra lateral en escritorio ── */`.
```css
  .shell{display:grid;grid-template-columns:232px minmax(0,1fr);min-height:100dvh}
  .shell > .side{position:sticky;top:0;z-index:6;display:flex;flex-direction:column;gap:var(--sp-3);height:100dvh;box-sizing:border-box;padding:var(--sp-5) var(--sp-3) var(--sp-4) var(--sp-4);background:transparent;border:0;overflow-y:auto}
  .side .sh{margin:0 var(--sp-2) var(--sp-2)}
  .side .sh .abrand{font-size:16px;font-weight:700;white-space:normal}
  .side nav{display:grid;gap:2px;padding:8px;border-radius:24px;background:var(--gl-tint);-webkit-backdrop-filter:blur(18px) saturate(180%);backdrop-filter:blur(18px) saturate(180%);box-shadow:var(--gl-sh),0 0 0 .5px var(--gl-edge),inset 0 1px 0 var(--gl-rim-b)}
  .sitem{width:100%;min-height:46px;border-radius:16px;padding:0 var(--sp-4);gap:var(--sp-3);font-size:16px;font-weight:600;color:var(--gl-ink)}
  .sitem svg{color:inherit;width:20px;height:20px}
  .sitem:hover{background:var(--press)}
  .sitem[aria-current="page"]{background:var(--gl-lens);color:var(--gl-on);box-shadow:none}
  .sitem:focus-visible{outline-color:var(--gl-on)}
  .side-foot{margin-top:auto;padding:0}
  .homecard{width:100%;min-height:56px;padding:6px 14px 6px 6px;border:0;border-radius:999px;background:var(--gl-tint);color:var(--fg);box-shadow:var(--gl-sh),0 0 0 .5px var(--gl-edge)}
  .homecard .home-txt small{color:var(--gl-ink)}
  .homecard .home-av{background:var(--accent);color:var(--accent-fg)}
  .homecard.current{box-shadow:0 0 0 2.5px var(--accent)}
  .content{max-width:1440px;margin:0;padding:var(--sp-5) clamp(24px,3vw,56px) var(--sp-12) var(--sp-4)}
```
   Y fuera de esa consulta: `@media (min-width:1200px){.shell{grid-template-columns:264px minmax(0,1fr)}}` y `@media (prefers-reduced-transparency:reduce){.side nav,.homecard{background:var(--surface);-webkit-backdrop-filter:none;backdrop-filter:none}}`.
3. `Sidebar.tsx`: la marca ya no se oculta al desplazar: borra el estado `scrolled`, su efecto, `data-scrolled` y los imports que sobren.
4. `Scene.css`: en `@media (min-width:900px)` añade `.scene.tall{left:232px;border-radius:0 0 0 32px}` y `@media (min-width:1200px){.scene.tall{left:264px}}`. La pantalla de acceso también usa la escena: acótalo con `.shell > .scene.tall`.
5. `App.tsx`: primer hijo de `<main className="content">`: `{!s.accessRevoked && !s.copyExpired && <button type="button" tabIndex={0} className="askbar" onClick={() => setAsking(true)}><AskMark /><span>Pide o apunta algo…</span><kbd aria-hidden="true">{/Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K'}</kbd></button>}`.
6. `Ask.css`, al final:
```css
/* Escritorio: campo siempre a la vista; la propuesta se abre a la derecha. */
.askbar{display:none}
@media (min-width:900px){
  .askbar{position:relative;z-index:3;display:grid;grid-template-columns:24px minmax(0,1fr) auto;align-items:center;gap:var(--sp-3);width:100%;max-width:640px;min-height:52px;margin-bottom:var(--sp-4);padding:0 var(--sp-3) 0 18px;border:0;border-radius:999px;background:var(--surface);color:var(--muted);font:500 16px var(--text);text-align:left;cursor:pointer}
  .askbar svg{width:22px;height:22px;color:var(--accent)}
  .askbar kbd{padding:4px 10px;border-radius:999px;background:var(--fill);color:var(--muted);font:600 13px var(--text)}
  .askbar:hover{box-shadow:inset 0 0 0 1.5px var(--line)}
  .askbar:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
  .sheet:has(.ask){inset:88px 24px auto auto;margin:0;width:min(440px,100vw - 48px);max-height:calc(100dvh - 112px)}
  .sheet-bg:has(+ .sheet .ask){background:rgb(0 0 0/.18)}
}
```
Capturas (ábrelas): `npm --prefix prototype run capturas -- hoy portatil costa claro` y `npm --prefix prototype run capturas -- compra ancho oceano oscuro`. Sin DESBORDE ni CONTRASTE nuevos. Después `npm --prefix prototype run check`.
PISTA DEL DIRECTOR (causa exacta): en `prototype/src/themes/estilos.css` las reglas nuevas quedaron FUERA del `@media (min-width:900px)` (por eso la barra lateral sale en el móvil) y se borraron cinco líneas comunes. Arréglalo así, sin tocar nada más:
1. Justo después del comentario `/* ── Común: barra lateral en escritorio ── */` vuelve a poner estas líneas:
.shell{position:relative}
/* Sin z-index: un contexto de apilado propio dejaba el modo cocina por debajo de la navegación. */
.content{position:relative}
.group,.rcard,.meal4{border:0;box-shadow:none}
.ghead{font-size:20px;font-weight:700;letter-spacing:-.02em;text-transform:none}
.ghead::before{display:none}
@media (min-width:900px){
2. Deja a continuación, dentro de esa consulta, las reglas que van de `.shell{display:grid;…}` a `.content{max-width:1440px;…}`, añade `.large{padding-top:var(--sp-4)}` y cierra con `}`.
3. La consulta que empieza por `@media (min-width:900px){.mr-switch{display:none}` queda en una línea: `@media (min-width:900px){.mr-switch{display:none}}` (borra de ella `.large` y su llave sobrante).
Las demás partes (App, Sidebar, Ask.css, Scene.css) están bien: no las toques. Después `npm --prefix prototype run check` y acaba.

Tu respuesta final es un mensaje de 4 líneas y la última debe ser exactamente:
ESTADO: HECHO
