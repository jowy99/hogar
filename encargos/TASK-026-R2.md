# TASK-026 (R2) · Atrás como en iOS, Acerca de y versión real
FILES: prototype/vite.config.ts prototype/src/pwa.ts prototype/src/vite-env.d.ts prototype/src/ui/HeaderButton/HeaderButton.tsx prototype/src/ui/HeaderButton/HeaderButton.css prototype/src/ui/LargeTitleHeader/LargeTitleHeader.tsx prototype/src/ui/LargeTitleHeader/LargeTitleHeader.css prototype/src/screens/AjustesScreen.tsx prototype/src/screens/AjustesScreen.css prototype/e2e/actualizacion.spec.ts
E2E: actualización|ajustes|perfil|responsive|teclado|aspecto|comensal
COMMIT: feat(ajustes): atrás como en iOS, Acerca de y versión real
PATCH: TASK-026-R2.a-medias
PRE:

Quejas del usuario: la versión no cambia (0.0.0 y la hora en que arrancó el servidor), la sección es fea y el botón de atrás no parece de iOS. Cópialo. No leas `REGLAS-UI.md`, sin imágenes, git ni documentos. `package.json` no se toca.
1. `vite.config.ts`: quita `BUILD_TIME` y `define`. Importa `type Plugin` de `vite` y `execSync` de `node:child_process`. Añade y pon `appVersion()` el primero en `plugins`:
```ts
const git = (args: string) => { try { return execSync(`git ${args}`, { cwd: import.meta.dirname, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch { return '' } }
/** Versión, compilación (número de commit) y fecha. En desarrollo se calcula en cada recarga. */
const appVersion = (): Plugin => {
  let serve = false
  return {
    name: 'app-version',
    configResolved(c) { serve = c.command === 'serve' },
    transformIndexHtml: () => [{ tag: 'meta', injectTo: 'head', attrs: { name: 'app-version', content: [pkg.version, git('rev-list --count HEAD') || '0', (serve && git('log -1 --format=%cI')) || new Date().toISOString()].join('|') } }],
  }
}
```
2. `vite-env.d.ts`: borra la línea de `__APP_VERSION__`. `pwa.ts`, la última línea pasa a:
```ts
const [version = '', build = '', builtAt = ''] = (document.querySelector('meta[name="app-version"]')?.getAttribute('content') ?? '').split('|')
/** Versión instalada: la lleva el propio documento, así cambia con cada publicación. */
export const APP_VERSION = { version, build, builtAt }
```
3. `actualizacion.spec.ts`: `oldVersion` pasa a `await page.locator('meta[name="app-version"]').getAttribute('content')`; `const version` pasa a `page.locator('meta[name="app-version"]')` y su lectura a `await version.getAttribute('content', { timeout: 3_000 })`. Nada más.
4. `HeaderButton.tsx`: con `back`, la etiqueta va oculta: `{back ? <span className="vh">{label}</span> : label}`. `HeaderButton.css`, la regla `.hbtn.back` pasa a `.hbtn.back{display:grid;place-items:center;width:44px;height:44px;margin-left:-4px;padding:0;border-radius:50%;background:var(--gl-tint);color:var(--fg);box-shadow:var(--gl-sh),0 0 0 .5px var(--gl-edge),inset 0 1px 0 var(--gl-rim-b)}` y añade `.hbtn.back .hbtn-chev{margin-right:2px}` y `@media (prefers-reduced-transparency:reduce){.hbtn.back{background:var(--surface)}}`.
5. `LargeTitleHeader.tsx`: propiedad nueva `inline?: boolean`; el contenedor es `cx('ios-top', scrolled && 'scrolled', inline && 'inline')`; con `leading` no se pinta `<HomeButton />` (`{!leading && <HomeButton />}`). CSS, al final: 
```css
/* Pantalla interior: título centrado en la barra, como en iOS. */
.ios-top.inline .ctitle{opacity:1}
@media (max-width:899px){.ios-top.inline + .large{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%)}}
```
6. `AjustesScreen.tsx`: en su `LargeTitleHeader`, `eyebrow={section ? undefined : HOUSEHOLD.name}` e `inline={!!section}`. El caso `'acerca'` pasa a:
```tsx
      case 'acerca':
        return (
          <>
          <div className="about">
            <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width={96} height={96} />
            <h3>Organizador del hogar</h3>
            <p>{update ? 'Hay una versión nueva' : 'No hay actualizaciones pendientes'}</p>
            {update && <button type="button" tabIndex={0} className="about-btn" onClick={() => void updateNow()}>Actualizar</button>}
          </div>
          <GroupedSection area="ajustes">
            <ListRow title="Versión" trailing={<span className="sub">{APP_VERSION.version}</span>} />
            <ListRow title="Compilación" trailing={<span className="sub">{APP_VERSION.build}</span>} />
            <ListRow title="Fecha" trailing={<span className="sub">{APP_VERSION.builtAt ? new Date(APP_VERSION.builtAt).toLocaleString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Desconocida'}</span>} />
          </GroupedSection>
          </>
        )
```
   (si `GroupedSection` exige `header`, usa `header="Detalles"`).
7. `AjustesScreen.css`, al final:
```css
.about{display:grid;justify-items:center;gap:4px;padding:var(--sp-6) var(--gutter) var(--sp-2);text-align:center}
.about img{border-radius:23px;margin-bottom:var(--sp-3)}
.about h3{margin:0;font:700 22px/1.2 var(--display);letter-spacing:-.02em}
.about p{margin:0;color:var(--muted)}
.about-btn{min-height:50px;margin-top:var(--sp-4);padding:0 var(--sp-8);border:0;border-radius:999px;background:var(--accent);color:var(--accent-fg);font:650 17px var(--text)}
.about-btn:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
```
YA APLICADO: los pasos 1 a 7 están hechos en el árbol. No los rehagas. Corrige solo esto:
A. `LargeTitleHeader.tsx`: el `<header>` pasa a `className={cx('large', inline && 'large-in')}` y el `h2` a `className={display || inline ? cx('vh', inline && 'vh-m') : undefined}`. `LargeTitleHeader.css`: borra el `@media (max-width:899px){.ios-top.inline + .large{…}}` y pon:
```css
@media (max-width:899px){.large-in{padding:0}}
@media (min-width:900px){.large h2.vh-m{position:static;width:auto;height:auto;margin:2px 0 0;overflow:visible;clip:auto;clip-path:none;white-space:normal}}
```
B. `AjustesScreen.tsx`, en `about`: en vez del `<img>`, `<span className="about-mark" aria-hidden="true"><AskMark /></span>` (importa `AskMark` de `./Ask`). `AjustesScreen.css`: borra `.about img{…}` y pon `.about-mark{display:grid;place-items:center;width:96px;height:96px;margin-bottom:var(--sp-3);border-radius:24px;background:var(--accent);color:var(--accent-fg)}` y `.about-mark svg{width:52px;height:52px}`.

Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 3 líneas y la última debe ser exactamente:
ESTADO: HECHO
