# Progreso

## B1 — Núcleo de dominio y operaciones (CON-02)

**Estado:** Completado. `npm run check` pasa sin errores.

**Archivos creados:**
- `src/core/model.ts` — Tipos de dominio (`Entity`, `Operation`, `OpResult`, etc.)
- `src/core/model.test.ts` — Tests de tipos de dominio y operación
- `src/core/fixtures.ts` — Datos ficticios (Hogar Ana, semana 9-15 nov 2026)
- `src/core/fixtures.test.ts` — Tests de datos ficticios
- `src/core/operations.ts` — Funciones de operación (create, update, delete, markPurchased, resolveOp, etc.)
- `src/core/operations.test.ts` — Tests de operaciones
- `vitest.config.ts` — Configuración de Vitest con `fake-indexeddb`

**Comandos ejecutados y resultado:**
- `npm run check` → pasa sin errores (tipos, lint, 57 tests en 3 archivos)

**Pendiente:**
- B3 — Sincronización simulada

**Estado:** Completado. `npm run check` pasa sin errores.

**Archivos creados:**
- `src/core/sync/adapter.ts` — Interfaz `SyncAdapter` (`push(deviceId, ops)`)
- `src/core/sync/fakeAdapter.ts` — Adaptador simulado en memoria (idempotencia, reutilización, dependencias, conflictos)
- `src/core/sync/types.ts` — Interfaz `SyncStatus`
- `src/core/sync/engine.ts` — Motor de sincronización (`syncNow`, `status`, `subscribe`, `clearEngine`, reintento exponencial)
- `src/core/sync/adapter.test.ts` — Tests del adaptador simulado (7 tests)
- `src/core/sync/engine.test.ts` — Tests del motor (4 tests)

**Archivos modificados:**
- `src/core/storage/repo.ts` — Añadida función `removeOps(ids)` para borrar operaciones aplicadas de la cola

**Comandos ejecutados y resultado:**
- `npm run check` → pasa sin errores (tipos, lint, 84 tests en 6 archivos)

**Pendiente:**
- B4 — PWA

### Revisión de B2 (Claude, revisor)
- B2 terminó con 13 tests fallando. Corregido: `keyPath` de `entities` es `data.id` (las entidades son `{type, data}`); quitada la operación falsa `__seed__` que `seedIfEmpty` metía en la cola; `blobs.put` sin clave explícita; límite de 20 fotos = fotos `local` de todo el dispositivo; la cola usa `add` (un `operationId` repetido falla en vez de sobrescribir); `tx.done.catch` para no dejar rechazos sin manejar. `npm run check`: 73 tests OK.

### Revisión de B3 (Claude, revisor)
- Corregido: sin red (`navigator.onLine === false`) no se entra en el bucle de reintentos; una operación en conflicto sale de la cola y queda en `meta` hasta que la persona decida (si no, se reenviaría siempre); `engine` usa `openDb()` compartido. 84 tests OK.

## B4 — PWA (service worker, manifiesto, iconos, meta tags)

**Estado:** Completado. `npm run check` pasa sin errores.

**Archivos creados:**
- `src/pwa.ts` — Registro SW con `virtual:pwa-register`, `needRefresh` (state con getter/setter/close), `updateNow()`, `initStorageInfo()` (llama `navigator.storage.persist()`), `storageInfo()`
- `src/vite-env.d.ts` — Referencias a `vite-plugin-pwa/client`, declaración `Window.__APP_VERSION__`
- `public/icons/icon.svg` — Casa en plum `#7A2E5C` sobre fondo `#FAFAFA`
- `scripts/icons.mjs` — Rasteriza SVG a PNGs (180/192/512) con Playwright chromium, genera maskable y apple-touch-icon

**Archivos modificados:**
- `vite.config.ts` — Plugin `VitePWA` con `registerType: 'prompt'`, `strategies: 'generateSW'`, manifiesto (name, short_name, description, lang, display, start_url, background_color, theme_color, icons), Workbox (navigateFallback, globPatterns), inyección `__APP_VERSION__`
- `index.html` — `lang="es"`, viewport-fit=cover, apple-mobile-web-app-capable, apple-mobile-web-app-status-bar-style, theme-color light/dark, apple-touch-icon

**Comandos ejecutados y resultado:**
- `npm run build` → genera `dist/sw.js`, `dist/manifest.webmanifest`, 19 módulos transformados, 19 entries precacheados (~280 KB)
- `npm run check` → pasa sin errores (tipos, lint, 84 tests en 6 archivos)

**Pendiente:**
- B5-B10

### Revisión de B4 (Claude, revisor)
- `src/pwa.ts` reescrito: `onNeedRefresh` no avisaba a la interfaz. API: `initPwa()`, `hasUpdate()`, `onUpdateAvailable(fn)`, `updateNow()`, `storageInfo()` (asíncrona), `APP_VERSION`. `__APP_VERSION__` declarado en `vite-env.d.ts`. Build genera `sw.js` y `manifest.webmanifest`.

## B5 — Tokens iOS y componentes de UI

**Estado:** Completado. `npm run check` pasa sin errores.

**Archivos creados:**
- `src/styles/tokens.css` — Tokens CSS extraídos de la dirección d4 ("Libreta nativa"): variables light/dark, familias tipográficas (SF Pro Display/Text), glass blur, safe area insets, colores iOS con acento plum `#7A2E5C`
- `src/ui/LargeTitleHeader.tsx` — Cabecera sticky con transición a glass al hacer scroll (props: title, subtitle, eyebrow, actions, large, showScroll)
- `src/ui/SegmentedControl.tsx` — Control segmentado estilo iOS con pill animado (props: options, selected, onChange)
- `src/ui/GroupedSection.tsx` — Sección agrupada estilo iOS con header/footer opcional y radio 14px
- `src/ui/ListRow.tsx` — Fila de lista con soporte para swipe actions, long press → ContextMenu, check circle, leading/trailing nodes, avatar
- `src/ui/CheckCircle.tsx` — Checkbox animado con efecto pop al marcar (props: checked, onChange, size)
- `src/ui/TabBar.tsx` — Barra de navegación flotante con efecto glass, 5 tabs con iconos SVG, respeta safe-area-inset-bottom
- `src/ui/Sheet.tsx` — Modal sheet deslizante desde abajo con handle, drag-to-dismiss, Escape/✕ cierra, ✓ confirma
- `src/ui/ContextMenu.tsx` — Menú contextual flotante con glass, auto-posicionado para evitar bordes de viewport, Escape cierra
- `src/ui/Avatar.tsx` — Avatar circular con inicial y color configurable
- `src/screens/Demo.tsx` — Página demo que muestra todos los componentes con datos ficticios (Hogar Ana, tareas de ejemplo)

**Archivos modificados:**
- `src/App.tsx` — Sustituida la landing por import y render de `Demo`
- `src/main.tsx` — Añadido `import './styles/tokens.css'`

**Comandos ejecutados y resultado:**
- `npm run check` → pasa sin errores (tipos, lint, 84 tests en 6 archivos). Solo warnings de oxlint (faltan `key` en SVGs de tabs, `setState` en effects en CheckCircle y Sheet).

**Pendiente:**
- B6 — Pantalla principal (hoy)
- B7 — Pantalla de tareas
- B8 — Pantalla de compra
- B9 — Pantalla de ajustes
- Layout macOS: sidebar flotante en anchos ≥ 900px (en vez de TabBar)

### Revisión de B5 (Claude, revisor)
- Sin correcciones necesarias. Todos los componentes siguen el patrón d4, respetan `prefers-reduced-motion`, tienen `aria-label` en botones de icono y roles ARIA donde aplica. Los tokens CSS cubren light y dark mode. `npm run check`: 84 tests OK.

## B6 — Pantallas restantes

**Estado:** Completado. `npm run check` pasa sin errores.

**Archivos creados:**
- `src/screens/TareasScreen.tsx` — Listado agrupado por miembro con SegmentedControl Pendientes/Hechas, reutiliza `TaskRow` de HoyScreen
- `src/screens/MenuScreen.tsx` — Menú semanal por día (comida/cena), enlaces a recetas vía callback `onOpenRecipe`
- `src/screens/CompraScreen.tsx` — Lista de compra con por comprar/comprado, sheet para nuevo artículo, swipe actions y menú contextual
- `src/screens/RecetasScreen.tsx` — Listado de recetas con miniaturas, detalle con galería, subida de foto (Blob→File), raciones ajustables, ingredientes escalados y pasos
- `src/screens/AjustesScreen.tsx` — Versión, almacenamiento, estado de sincronización, gestión de conflictos con Banner/TextButton, reset de datos con Sheet

**Comandos ejecutados y resultado:**
- `npm run check` → pasa sin errores (tipos, lint, 84 tests en 6 archivos). Solo warnings preexistentes en `components.tsx`.

**Pendiente:**
- Ninguno para el bloque B6.

### B5–B6 (Claude, revisor y autor)
- B5 y B5b de claude-local descartados: estilos en línea y agotó su contexto leyendo la maqueta. Escritos por Claude: `src/styles/ios.css` (de la dirección 4), `src/ui/Icon.tsx`, `src/ui/components.tsx`, `src/state/{store,image,dates}.ts`, `src/App.tsx`, `HoyScreen`, `NewTaskSheet`.
- `fakeAdapter`: `markPurchased` ya no borra el artículo; el conflicto forzado es de un solo uso. Versión optimista en el cliente (cada cambio sube versión y envía la anterior como `baseVersion`).
- B6 (claude-local) hizo Tareas, Menú, Compra, Recetas y Ajustes. Corregido: faltaba añadir fotos si la receta no tenía ninguna, doble compresión, Ajustes sin listas agrupadas, barra de pestañas fija en móvil.
- **Fallo real encontrado en WebKit**: `addPhoto` hacía `await blob.arrayBuffer()` dentro de la transacción y Safari la cerraba («transaction is inactive»). Ahora lee el archivo antes. fake-indexeddb no lo detectaba: lo cubrirá el E2E en WebKit.
- Comprobado con Playwright/WebKit 393×852: añadir foto → sin red → recargar → la foto sigue (1 imagen) y Ajustes muestra 1 cambio sin enviar.

## B9 — Pruebas E2E con Playwright

**Estado:** Completado. `npm run check` pasa sin errores.

**Archivos creados:**
- `playwright.config.ts` — Proyectos `chromium` (Pixel 7) y `webkit` (iPhone 15 Pro), `baseURL` http://localhost:4173, reintentos, screenshot on failure
- `e2e/hoy.spec.ts` — Flujo Hoy: carga, pestañas, toggle tareas, menú contextual, nueva tarea, navegación a recetas
- `e2e/recetas.spec.ts` — Flujo Recetas: list, detalle, scroll galería, raciones, ingredientes escalados, subir foto
- `e2e/teclado.spec.ts` — Navegación por teclado: Tab→fila tarea, foco en círculo, toggle con Space, menú contextual con clic derecho, sheet con Enter, cierre con clic en overlay

**Archivos modificados:**
- `src/App.tsx` — Router hash: `/#hoy`, `/#recetas`, `/#recetas/<id>`, `/#ajustes`, `/#compra`
- `src/main.tsx` — `import './styles/ios.css'`

**Comandos ejecutados y resultado:**
- `npx playwright test` → 6 tests × 2 browsers = 12 OK
- `npm run check` → pasa sin errores (tipos, lint, 84 tests en 6 archivos). Solo warnings preexistentes en `components.tsx`.

**Pendiente:**
- B10 — Guion de pruebas en dispositivos
- Integración E2E en CI

### Revisión de B9 (Claude, revisor)
- 10 tests E2E en verde (Chromium Pixel 7 + WebKit iPhone 15 Pro): persistencia sin red con foto, cola tras recargas con service worker, teclado. Borrados dos specs de depuración.
- Hallazgo de accesibilidad pendiente: en WebKit (como Safari en Mac por defecto) Tab no llega a la casilla `.circle`; además la fila `.front` es enfocable y contiene un botón (control interactivo anidado). El test usa `focus()` directo en la casilla. Revisar el patrón de fila en la siguiente iteración.

## B10 — Guion de pruebas en dispositivos

**Estado:** Completado. `npm run check` pasa sin errores.

**Archivos creados:**
- `../reviews/platforms.md` — Tabla de dispositivos (iPhone 17 Pro, Mac + Safari, Windows 11 + Edge, Android opcional), 18 pasos numerados (instalar, abrir, editar, foto, modo avión, reconectar, sincronizar, actualizar, teclado), columna de resultados con «no comprobado», sección «Comprobado en simulación» con los 5 escenarios de Playwright (persistencia offline con foto en WebKit y Chromium, cola tras recargas en ambos, teclado en Chromium), limitaciones de la simulación, instrucciones para servir `dist/` por HTTPS y probar actualizaciones en iPhone.

**Archivos modificados:**
- `docs/PROGRESO.md` — Actualizada la sección pendiente de B9.

**Comandos ejecutados y resultado:**
- `npm run check` → pasa sin errores (tipos, lint, 84 tests en 6 archivos). Solo warnings preexistentes en `components.tsx`.

**Pendiente:**
- Pruebas reales en dispositivo (iPhone 17 Pro, Mac, Windows).
- Integración E2E en CI.

### Tab en las casillas (Claude)
- La casilla tiene `tabIndex={0}` explícito (Safari solo tabula botones que lo tienen) y la fila con casilla ya no es enfocable (sin controles anidados). Shift+F10 / tecla Menú desde la casilla abre el menú contextual.
- `e2e/teclado.spec.ts` ahora exige llegar a la casilla con Tab en Chromium y WebKit. 6/6 E2E y 84 unitarios en verde.

### Componentes y Liquid Glass (Claude)
- La interfaz se organiza por componentes: `src/ui/<Componente>/<Componente>.tsx` + `.css` (Banner, ContextMenu, EventRow, GroupedSection, Icon, IconButton, LargeTitleHeader, ListRow, MealCard, SegmentedControl, Sheet, Sidebar, TabBar, TextButton) y `src/ui/index.ts` como punto de entrada. Estilos globales: `src/styles/tokens.css`, `base.css`, `glass.css`. Desaparece `ios.css`.
- Liquid Glass como material compartido `.glass` (tinte, desenfoque y saturación, borde especular y brillo superior) solo en la capa de navegación y controles: barra de pestañas, botones redondos, control segmentado, hojas, menú contextual y barra lateral. El contenido sigue opaco.
- Barra de pestañas y control segmentado con lente que se desliza con muelle; la barra se compacta al desplazar hacia abajo. Cabecera sin barra sólida: borde difuminado al desplazar. Hojas flotantes con esquinas de 34 px.
- Accesibilidad: `prefers-reduced-transparency` vuelve las superficies opacas, `prefers-contrast: more` añade borde sólido, `prefers-reduced-motion` quita animaciones. Tinte subido (claro .68, oscuro .74) para que el texto que pasa por debajo no compita.
- Limitación de la verificación: Playwright WebKit sin interfaz no pinta `backdrop-filter`; en Chromium sí se ve el desenfoque. Falta verlo en Safari real.
- `npm run check` 84 OK, E2E 6/6.

### Actualización con cola pendiente (Claude)
- Nuevo `UpdatePill` (aviso de vidrio arriba: «Nueva versión disponible», con cuántos cambios sin enviar se conservan, y botón «Actualizar») y hook `useUpdateAvailable` (también en Ajustes; sustituye un `onUpdateAvailable` que no repintaba y no se desuscribía).
- `e2e/actualizacion.spec.ts` (AC-18): cambio sin enviar → se recompila en la misma URL → aparece el aviso → Actualizar → versión distinta y el cambio sigue en cola. Pasa en Chromium y WebKit.
- E2E en puerto 4174 y carpeta `dist-e2e` para no interferir con la vista previa en 4173. 8/8 E2E, 84 unitarios.

### Tab en todos los botones (Claude, 17:35)
- `tabIndex={0}` explícito en IconButton, MealCard, Sidebar, SegmentedControl, TabBar, UpdatePill, TextButton y el input de «Añadir foto», para que Safari los incluya al tabular. `npm run check` en verde. E2E «Tab recorre los botones principales» añadido en `e2e/teclado.spec.ts`: 10/10 E2E (Chromium y WebKit), 84 unitarios. `vite.config.ts` usa `import.meta.dirname`.

### Preparación del despliegue (Claude, 17:45)
- `APP_BASE` permite publicar en la raíz o en una subcarpeta (`base`, `start_url`, `scope`, `navigateFallback` e iconos con `%BASE_URL%`). Comprobado en WebKit: build en `/hogar/` abre y funciona sin red.
- `public/.htaccess` (Apache): sin caché para `sw.js`, `registerSW.js`, `index.html` y manifiesto; caché larga para `assets/`; tipo MIME del manifiesto; HTTPS obligatorio.
- `npm run paquete` genera `organizador-hogar.zip`. Instrucciones en `DESPLIEGUE.md`, enlazadas desde `reviews/platforms.md`.
- `npm run check`: 84 OK.
- E2E de actualización estabilizado: fallaba ~1 de cada 4 veces en Chromium porque la prueba navegaba antes de la recarga del service worker nuevo y cortaba su activación. Ahora espera a esa recarga y luego comprueba la versión; 6/6 repeticiones en verde en ambos navegadores. Suite completa 10/10.

## TASK-005 · Integración con el servidor (12 nov)

Plan en `reviews/client-local.md`. Cada bloque con su commit en `feat/task-001-prototipo`.

- **F1a** `OpResult` con `status` y códigos de `op-result.json`; conflicto con `current = { version, data }`; los conflictos ya guardados con la forma antigua se normalizan al cargarlos.
- **F1b** UUID en todos los identificadores (hogar y miembros con los del servidor) e IndexedDB v2 que migra entidades, fotos, cola y conflictos sin perder datos (`storage/migration.test.ts`).
- **F1c** `MemberProfile` (restricciones y gustos, Q-09) en el modelo y el estado, con `saveProfile`.
- **F2** `createHttpAdapter` (push) que quita `id` y `version` locales del payload. **F3a** `pull` con cursor; 404 = acceso retirado.
- **F6** Pantalla de perfil en Ajustes > Comensales (E2E `perfil.spec.ts` en Chromium y WebKit). `TextButton` recupera sus estilos y `Sheet` enfoca el primer campo.
- «Nueva tarea»: etiqueta visible y Enter compatible con IME.
- Estado: 118+ pruebas unitarias y 12 E2E en verde.
- Pendiente: F3b (aplicar el pull), F4 (fotos en dos pasos), F5 (caducidad de 30 días) y elegir en la app entre el adaptador simulado y el real.
- **F3b/F3c/F5** Pull aplicado en la copia local, la app usa el servidor real con `VITE_SYNC_URL` y avisos de copia caducada (30 días) y acceso retirado.
- **F4** Fotos en dos pasos: sin red se guardan en el dispositivo; al sincronizar se reservan y se suben (`uploads.ts`), después del push para que la receta exista.
- **E2E contra el servidor real** (`npm run e2e:servidor`): perfil enviado, validado y recibido en otra instalación; acceso retirado; foto subida sin ubicación que Leo descarga y Carla no. 4/4 en Chromium y WebKit, repetido.
- Pendiente: el E2E simulado falló 1 vez de 5 ejecuciones seguidas (no se vio cuál; las 4 siguientes en verde). Vigilar.
- **F8** Compra prevista desde el menú (REQ-03). **F9** Crear y editar recetas (REQ-07). **F10** Menú manual con huecos, añadir, mover y quitar (REQ-02).
- Arreglos de paso: hojas desplazadas fuera de pantalla en escritorio, estilos base de `TextButton`, foco inicial de `Sheet`, regla global de `select` que pisaba las hojas.
- Estado: 173 pruebas unitarias; E2E simulado 18/18; E2E contra servidor 4/4.
- **F11** Audiencia de eventos con la forma del contrato (`core/audience.ts`), IndexedDB v3 y filtro de visibilidad en Hoy (REQ-11).
- **F12** Hoja de eventos con «Quién lo ve» (solo yo, hogar excepto…, por rol, personas). E2E `e2e-servidor/agenda.spec.ts` (AC-11).
- **F13** La vista Semana muestra los eventos visibles de cada día.
- **F14** Lógica y store de sugerencias de menú (REQ-09): aceptar comprueba la versión de la comida (AC-09). Contrato y servidor en S8.
- **F15** Pantalla de sugerencias: aceptar, descartar, pedir otra opción, responder y retirar. E2E `e2e-servidor/sugerencias.spec.ts` (AC-09). Commit `b7e0c46`.
- **Dirección visual «Mesa de casa»** (commit `b91f22c`): crema, ciruela y terracota; títulos en New York; sin vidrio ni botones flotantes; acciones de texto en la cabecera; escritorio con Hoy en dos columnas. Elegida por el usuario.
- **Animaciones y Liquid Glass (26-11-2026)**: navegación como iOS con View Transitions (`state/route.ts`, `core/navDirection.ts`): entrar empuja, volver retira, pestañas con fundido; en pantallas anchas, deslizamiento corto. Vidrio neutro (sin tono de la app) en barra, lente y botones flotantes; al pulsar crecen. Lente de la barra que se arrastra, sale y aumenta los iconos (imitación: Safari no permite refracción real). Pulsación con rebote, listas que se recolocan (`ui/motion/useFlip`), hoja que se baja con el dedo (`Sheet/useSheetDrag`), lente que viaja en la barra lateral. Todo respeta reducir movimiento y transparencia. Commits `d086fb2`…`8158e6d`; vuelta atrás: etiqueta `antes-animaciones-2026-11-26`. 628 unitarias y 208 E2E en verde. Sin probar en iPhone real.
- **26-11-2026 (orquestador, encargos a `claude-local`)**: chat con «Nombre, imperativo» y «fecha + plato» (`ba79118`); Tareas ordena los turnos de rutina por fecha (`b41d21f`); «Cambios sin enviar» ya no dice «Ninguno» mientras envía, causa del fallo intermitente de agenda con servidor (`c7653ff`). 635 unitarias, E2E 210/210, servidor 26/26 en 6 vueltas.
