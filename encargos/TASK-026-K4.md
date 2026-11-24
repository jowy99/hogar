# TASK-026 (K4) · Botones de Apple y Google como en una app real
FILES: prototype/src/ui/BrandButton/BrandButton.tsx prototype/src/ui/BrandButton/BrandButton.css prototype/src/ui/index.ts prototype/src/screens/AuthScreen.tsx prototype/src/screens/CalendarFeedSheet.tsx prototype/src/screens/CalendarFeedSheet.css
E2E: acceso|#ajustes|teclado
COMMIT: feat(ui): botones de Apple y Google con su marca
PATCH:
PRE:

Decisión del usuario: Apple siempre negro, Google siempre blanco, con su logotipo, en claro y oscuro y en los nueve temas. Aquí se permiten `#000`, `#fff` y los colores de marca. No leas `REGLAS-UI.md`, sin imágenes, git ni documentos. No cambies nombres accesibles de los botones de acceso.
1. `ui/BrandButton/BrandButton.tsx`: `export function BrandLogo({ brand }: { brand: 'apple' | 'google' })` con los dos SVG que hoy están en `AuthScreen.tsx` (cópialos enteros; `aria-hidden="true"`, `className="bbtn-logo"`, el de Apple con `fill="currentColor"`). Y `export const brandClass = (brand: 'apple' | 'google') => \`bbtn bbtn-${brand}\``. Expórtalo en `ui/index.ts`.
2. `BrandButton.css` (impórtalo en el TSX):
```css
/* Marcas: Apple en negro y Google en blanco en todos los temas. */
.bbtn{display:flex;align-items:center;justify-content:center;gap:10px;box-sizing:border-box;width:100%;min-height:50px;padding:0 var(--sp-5);border:0;border-radius:999px;font:600 16px var(--text);text-decoration:none;text-align:center;cursor:pointer}
.bbtn-apple{background:#000;color:#fff;box-shadow:inset 0 0 0 1px rgb(255 255 255/.28)}
.bbtn-google{background:#fff;color:#1f1f1f;box-shadow:inset 0 0 0 1px #747775}
.bbtn-logo{width:20px;height:20px;flex:none;stroke:none}
.bbtn-apple .bbtn-logo{margin-top:-2px}
.bbtn:active{opacity:.82}
.bbtn:disabled{opacity:.6}
.bbtn:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
```
3. `AuthScreen.tsx`: los botones de Google y Apple usan `className={brandClass('google')}` y `className={brandClass('apple')}` con `<BrandLogo brand="…" />` en lugar del SVG escrito ahí; el de Apple va primero. Mismos textos y `onClick`.
4. `CalendarFeedSheet.tsx`: título de la hoja `Tu calendario`; el enlace de Apple es `<a className={brandClass('apple')} href={links.apple}><BrandLogo brand="apple" />Añadir a Apple Calendario</a>` y el de Google, igual con `google` (conserva `target` y `rel`). «Copiar enlace» y la dirección pasan a una fila: `<div className="cfeed-link"><code>{links.https}</code><button type="button" tabIndex={0} aria-label="Copiar enlace" onClick={() => void copy()}>Copiar</button></div>`. El párrafo del enlace secreto queda en: «Es secreto: quien lo tenga verá estos eventos. Google puede tardar alrededor de un día en actualizarse.» y, justo antes de «Desactivar enlace», `<p className="cfeed-mu">Si lo desactivas, lo que ya se haya descargado no se borra.</p>` (solo con `active`). Cuando se copia, `said` se muestra también a la vista: cambia `<p className="vh" role="status">` por `<p className="cfeed-mu" role="status">`.
5. `CalendarFeedSheet.css`: borra `.cfeed-btn.strong` y `.cfeed-url`, y añade:
```css
.cfeed-link{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:var(--sp-2);padding-left:var(--sp-4);border-radius:999px;background:var(--fill)}
.cfeed-link code{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;user-select:all;-webkit-user-select:all}
.cfeed-link button{min-height:48px;padding:0 var(--sp-5);border:0;border-radius:999px;background:none;color:var(--accent);font:650 15px var(--text)}
.cfeed-link button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
```
Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 4 líneas y la última debe ser exactamente:
ESTADO: HECHO
