# TASK-022 (H7) · Avisos y cuenta en Ajustes

## 1. `prototype/src/state/notices.ts` (nuevo)
Estado con `useSyncExternalStore`: `useNotices(): { list: Notice[]; unread: number }`, `refreshNotices(): Promise<void>` y `markNoticesRead(): Promise<void>`. Solo hace algo si `HOUSEHOLD.real` (de `./store`). `startNotices()` pide los avisos al empezar, cada 60 s y al volver la pestaña a estar visible; llamarla dos veces no duplica el intervalo. La API: `createHouseholdApi({ baseUrl: import.meta.env.VITE_SYNC_URL ?? '' })` de `./householdApi` (`notices()`, `readNotices()`). Si falla, conserva lo que había.

## 2. `prototype/src/screens/NoticesBanner.tsx` (nuevo)
`export function NoticesBanner()`: llama a `startNotices()` en un `useEffect`. Si `unread > 0`, un `<Banner tone="info" actions={…}>` con el aviso sin leer más reciente: join_request «**Nombre @usuario** quiere entrar en tu hogar.» con botón «Ver solicitud» (`markNoticesRead()` y `location.hash = 'ajustes'`); joined «**Nombre @usuario** ha entrado en tu hogar.»; request_accepted «Ya formas parte de este hogar.»; request_rejected «No han aceptado tu solicitud.». Los demás llevan «Entendido» (`markNoticesRead()`). Si hay más de uno, añade «y N más».

## 3. `prototype/src/screens/AccountSection.tsx` (nuevo)
`export function AccountSection({ me }: { me: Me['account'] | null })` (tipo `Me` de `../state/householdApi`). Solo se muestra si `HOUSEHOLD.real` y `me`. `GroupedSection header="Tu cuenta" area="ajustes"`:
- `ListRow title={`@${me.username}`} subtitle="Tu nombre de usuario" link` → abre una `Sheet` «Cambiar nombre de usuario» con `FormRow` «@», texto «Solo se puede cambiar una vez cada 30 días. El anterior queda reservado.» y guardar con `api.changeUsername`. Muestra `r.error` si falla; si va bien, recarga la página.
- `<label className="frow"><span>Preguntar en qué hogar entrar al abrir</span><input type="checkbox" …/></label>`: valor `preferences.askHousehold !== false`; al cambiar `api.preferences({ askHousehold })` (si falla, vuelve al valor anterior y muestra el error).
- `ListRow title="Cambiar de hogar"` → `clearActiveHousehold()` (de `../state/household`), `sessionStorage.removeItem('hogar-elegido')` y `location.reload()`.
- Notificaciones: si `'PushManager' in window` y hay service worker, fila con casilla «Notificaciones en este dispositivo». Activar: `Notification.requestPermission()`; si se concede, `api.pushKey()` (si falla con PUSH_DISABLED u otro error, texto «Este servidor no tiene notificaciones activadas.»), `registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })` con la clave base64url pasada a Uint8Array, y `api.savePush(sub.endpoint)`. Desactivar: `api.removePush(endpoint)` y `sub.unsubscribe()`. Estado inicial con `getSubscription()`. Si se deniega el permiso: «Las notificaciones están bloqueadas en el navegador.».

## 4. `prototype/public/push-sw.js` (nuevo)
```js
// Avisos push sin contenido: el texto es genérico y la app pide los avisos con su sesión.
self.addEventListener('push', (e) => {
  e.waitUntil(self.registration.showNotification('Organizador del hogar', { body: 'Tienes un aviso en tu hogar.', icon: 'icons/icon-192.png', tag: 'aviso-hogar' }))
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((cs) => (cs.length ? cs[0].focus() : self.clients.openWindow('./#ajustes'))))
})
```
En `prototype/vite.config.ts`, dentro de `workbox`, `importScripts: ['push-sw.js']`.

No toques `App.tsx`, `HoyScreen.tsx` ni `AjustesScreen.tsx`: los conecta otro encargo.
Comprueba con `npm --prefix prototype run check`. Si una prueba falla, corrige el código, nunca la aserción. Resume en 5 líneas.
