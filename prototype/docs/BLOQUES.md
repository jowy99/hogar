# Bloques de trabajo

Haz solo el bloque indicado. Cada bloque termina con `npm run check` en verde y una entrada en `docs/PROGRESO.md`.

## B1 · Modelo, operaciones y datos ficticios (`src/core/`)
- `model.ts`: tipos `Member {id,name,initial,role:'admin'|'adulto'|'menor'}`, `Task {id,title,date,time?,durationMin?,assigneeId,done,version}`, `CalendarEvent {id,title,date,start,end,audience:string[],version}`, `Recipe {id,name,servings,minutes,ingredients:{name,qty,unit}[],steps:string[],photoIds:string[],version}`, `Meal {id,date,slot:'comida'|'cena',recipeId?,title,servings,version}`, `ShoppingItem {id,name,qty,unit,purchased,source:'manual'|'menu',version}`, `Attachment {id,recipeId,mime,size,status:'local'|'subiendo'|'disponible'}`. Union `Entity` y `EntityType`.
- `operations.ts` según CON-02: `Operation {operationId,scopeId,entityId,entityType,action:'create'|'update'|'delete'|'markPurchased',baseVersion:number|null,dependsOn:string[],payload,createdAt}`. Funciones puras `createOp(...)`. Tipos de respuesta `OpResult` = `applied{version}` | `conflict{current}` | `rejected{code}` | `waiting_dependency`.
- `fixtures.ts`: semana 9–15 nov 2026 con al menos 2 tareas/día, una cena/día, 3 recetas, 6 artículos de compra, 2 eventos (dentista de Nora miércoles 17:30–18:15 con audiencia Ana y Leo).
- Tests: forma de operaciones, fixtures coherentes (fechas dentro de la semana, asignados existen).
- Añade a `package.json` el script `"check": "tsc -b && oxlint && vitest run"` y `"test": "vitest run"`. Crea `vitest.config.ts` (environment `node`, setupFiles que importe `fake-indexeddb/auto`).

## B2 · Almacenamiento local (`src/core/storage/`)
- `db.ts`: abre IndexedDB `organizador` v1 con stores `entities` (clave `id`, índice `type`), `queue` (clave `operationId`, índice `createdAt`), `blobs` (clave id del adjunto), `meta`.
- `repo.ts`: `seedIfEmpty()`, `list(type)`, `get(id)`, `save(entity, op)` **en una sola transacción** sobre `entities`+`queue`, `remove(id, op)`, `addPhoto(recipeId, blob)` que guarda Blob + Attachment + operación en una transacción y rechaza si hay ≥ 20 fotos locales, `getPhoto(id)`, `pendingOps()`, `resetAll()`.
- Tests con fake-indexeddb: persistencia tras cerrar y reabrir la BD, atomicidad (si falla la cola no se guarda la entidad), orden de la cola, límite de 20 fotos, foto recuperable como Blob.

## B3 · Sincronización simulada (`src/core/sync/`)
- `adapter.ts`: interfaz `SyncAdapter { push(deviceId, ops): Promise<Record<operationId, OpResult>> }`.
- `fakeAdapter.ts`: servidor en memoria. Aplica versiones, devuelve `conflict` si `baseVersion` no coincide, idempotente por `operationId` (mismo recibo), `INVALID_OPERATION_REUSE` si cambia el payload con el mismo id, `waiting_dependency` si falta `dependsOn`. Opción `forceConflictFor(entityId)` para pruebas.
- `engine.ts`: `syncNow()` envía la cola en orden, borra las aplicadas, marca conflictos (store `meta`), reintenta fallos de red con retroceso 1s,2s,4s… máx 60s. `status()` → `{online, pending, conflicts, lastSyncAt}`. Suscripción a cambios.
- Tests: aplicar una vez, reintento idempotente, conflicto, dependencia, sin red no borra la cola.

## B4 · PWA (instalable, offline, actualización)
- `vite.config.ts` con `VitePWA({ registerType:'prompt', strategies:'generateSW', manifest:{ name:'Organizador del hogar', short_name:'Hogar', lang:'es', display:'standalone', start_url:'/', background_color:'#F2F2F7', theme_color:'#F2F2F7', icons:[192,512 png + maskable] }, workbox:{ navigateFallback:'/index.html', globPatterns:['**/*.{js,css,html,svg,png,webmanifest}'] } })`.
- Iconos en `public/icons/`: genera un SVG (casa sencilla en ciruela `#7A2E5C` sobre fondo claro) y PNG 180/192/512 con un script `scripts/icons.mjs` que use Playwright para rasterizar. `apple-touch-icon` 180.
- `index.html`: `lang="es"`, `viewport-fit=cover`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style=default`, `theme-color` claro/oscuro, título.
- `src/pwa.ts`: registra el SW con `virtual:pwa-register`; expone `needRefresh` y `updateNow()`. La cola vive en IndexedDB, así que actualizar nunca la borra. Llama a `navigator.storage.persist()` al arrancar y expone `storageInfo()` (persistente sí/no, uso, cuota).
- Inyecta la versión de build (`__APP_VERSION__` = versión de package.json + fecha/hora) con `define`.
- Comprobar: `npm run build` genera `sw.js` y `manifest.webmanifest`.

## B5 · Tokens y componentes iOS (`src/styles/`, `src/ui/`)
Referencia visual obligatoria: `../reviews/direcciones/direcciones-visuales.html`, dirección **d4** (clases `.d4`, `.ios-top`, `.segctl`, `.group`, `.row`, `.circle`, `.tab4`, `.sheet`, `.ctx`, `.mac`). Copia sus valores, no inventes otros.
- `tokens.css`: tokens de `.d4` y `.d4.dark` como `:root` + `@media (prefers-color-scheme: dark)`. Fuente del sistema. Fondo `--bg`.
- Componentes: `LargeTitleHeader` (título grande que se encoge en barra de vidrio al desplazar, subtítulo, eyebrow, acciones), `SegmentedControl`, `GroupedSection` (cabecera + grupo), `ListRow` (con `swipeActions`, pulsación larga → `ContextMenu`), `CheckCircle` (animación pop), `TabBar` (flotante de vidrio, 5 pestañas), `Sheet` (sube desde abajo, foco atrapado, Escape y ✕ cierran, ✓ confirma), `ContextMenu` (fondo atenuado, flechas y Escape), `Avatar`.
- Ancho ≥ 900 px: layout tipo macOS (barra lateral flotante en vez de TabBar).
- Respeta `env(safe-area-inset-*)` en cabecera y TabBar.

## B6 · Estado de la app y pantallas Hoy y Semana
- `src/state/store.ts`: hook `useStore()` sobre `repo` + `engine` (sin librerías). Recarga tras cada `save`.
- `App.tsx`: arranque → `seedIfEmpty()` → pestañas Hoy, Tareas, Menú, Compra, Recetas (estado de pestaña en la URL hash).
- Pantalla **Hoy**: eyebrow «Miércoles, 11 de noviembre», título «Hoy», subtítulo «Hogar Ana · Sin conexión» solo si offline o «· N cambios sin enviar» si hay cola. Segmented Hoy/Semana. Secciones Cena (tarjeta con foto), Agenda, Tareas — igual que la maqueta d4.
- **Semana**: lista por días, hoy resaltado.
- Marcar tarea hecha → `save()` con operación `update`. Deslizar: Hecho / Borrar. Menú contextual: Editar, Mover a mañana, Cambiar responsable, Borrar.
- Botón ＋ → Sheet «Nueva tarea» (título, día, hora, duración, responsable) que crea la tarea.

## B7 · Pantallas Tareas, Menú, Compra, Recetas
- **Tareas**: todas las tareas agrupadas por responsable; filtro segmentado Pendientes/Hechas.
- **Menú**: comidas y cenas por día; tocar una abre la receta.
- **Compra**: lista con casillas (`markPurchased`), añadir artículo manual en Sheet, sección «Comprado» plegada.
- **Recetas**: lista con miniatura; detalle con ingredientes escalables por raciones (stepper), pasos, galería de fotos y botón «Añadir foto» (`<input type=file accept="image/*">`). Comprime en el cliente con canvas a máx 1600 px de lado, JPEG calidad 0.8, objetivo < 500 KB; guarda con `addPhoto`. Una foto local muestra icono de nube tachada.
- Estados en todas: vacío (texto + acción), pendiente de enviar, conflicto (aviso con «Mantener la mía» / «Usar la otra»), acceso denegado (texto).

## B8 · Ajustes y diagnóstico
- Pantalla Ajustes (icono de engranaje en la cabecera de Hoy): versión de build, almacenamiento persistente sí/no, uso y cuota, operaciones en cola, conflictos, botón «Sincronizar ahora», interruptor «Simular conflicto en la próxima sincronización», «Actualizar app» si hay versión nueva, «Borrar datos locales» con confirmación en Sheet.
- `online`/`offline` del navegador reflejado en el estado.

## B9 · Pruebas E2E (`e2e/`, Playwright)
- `playwright.config.ts`: proyectos `chromium` y `webkit` con viewport iPhone 15 Pro; `webServer` = `npm run build && npm run preview -- --port 4173`.
- Escenario principal: abrir → marcar una tarea → añadir una foto a una receta (fichero de prueba en `e2e/fixtures/foto.jpg`) → `context.setOffline(true)` → recargar → la tarea sigue hecha, la foto se ve y Ajustes muestra la cola > 0 → online → «Sincronizar ahora» → cola 0.
- Escenario actualización: la cola sobrevive a recargar con un SW nuevo (al menos comprobar que la cola persiste tras `page.reload()` con el SW activo).
- Escenario teclado: recorrer Hoy con Tab, marcar con Espacio, abrir y cerrar Sheet con Escape.
- Script `"e2e": "playwright test"`.

## B10 · Guion de pruebas en dispositivos
- Escribe `../reviews/platforms.md`: tabla por destino (iPhone, Android, Mac, Windows) con dispositivo, versión de SO y navegador, versión de la app, y pasos numerados: instalar desde el enlace, abrir desde el icono, editar, añadir foto, cerrar del todo, modo avión, reabrir, comprobar, reconectar, sincronizar, publicar actualización con cambios pendientes, teclado. Columna resultado con ✅/❌/«no comprobado» y evidencia. Todo en «no comprobado» por ahora.
