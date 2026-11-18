# TASK-012 (A4) · Conectar la pantalla de acceso a la app

Actúas como **agente de frontend**. Modifica SOLO: `prototype/src/state/store.ts` (solo la línea de `export const ME`), `prototype/src/App.tsx`, `prototype/src/screens/AjustesScreen.tsx`, `prototype/playwright.config.ts`; crea `prototype/e2e/sesion.json` y `prototype/e2e/acceso.spec.ts`. No leas otros archivos salvo `prototype/src/screens/AuthScreen.tsx` (solo su primera función, para ver sus props).

## Lo que ya existe
```ts
// '../state/auth' (desde App: './state/auth'): readSession(): Session | null; clearSession(); Session = { accountId; name; email; method; since }
// './screens/AuthScreen': AuthScreen({ onSignedIn: () => void })
```

## 1. `store.ts`: la cuenta sale de la sesión
Sustituye `export const ME = import.meta.env.VITE_TEST_ACCOUNT ?? MEMBER_IDS['member-ana']` por:
```ts
/** Cuenta de este dispositivo: la de prueba si se fija por entorno; si no, la de la sesión; si no, la ficticia de Ana. */
export const ME = import.meta.env.VITE_TEST_ACCOUNT ?? readSession()?.accountId ?? MEMBER_IDS['member-ana']
```
e importa `readSession` de `'./auth'`.

## 2. `App.tsx`: sin sesión, pantalla de acceso
- Al principio de `App` (antes de cualquier otro hook que dependa de datos, pero respetando el orden de hooks: ponlo como **primer** hook): `const [session] = useState(readSession)`.
- Si `!session && !import.meta.env.VITE_TEST_ACCOUNT`, devuelve `<AuthScreen onSignedIn={() => location.reload()} />` **antes** de pintar la app. Para no romper el orden de hooks, calcula `const needsLogin = !session && !import.meta.env.VITE_TEST_ACCOUNT` arriba y haz el `return` de la pantalla de acceso **después** de declarar todos los hooks existentes de `App` (justo donde hoy está `if (!s.ready) return …`, antes de ese `if`).
- Al iniciar sesión se recarga la página para que la cuenta (`ME`) se lea de la sesión nueva.

## 3. `AjustesScreen.tsx`: sección «Cuenta» y cerrar sesión
Justo después de la sección «Apariencia», añade:
```tsx
<GroupedSection header="Cuenta" area="ajustes">
  <ListRow title={session?.name ?? 'Cuenta de prueba'} subtitle={session?.email ?? 'Sin sesión'} />
  <ListRow title={<span className="danger-text">Cerrar sesión</span>} onClick={() => { clearSession(); location.reload() }} />
</GroupedSection>
```
con `const session = readSession()` al principio del componente e importando `readSession` y `clearSession` de `'../state/auth'`.

## 4. Pruebas e2e
- Crea `prototype/e2e/sesion.json` (estado de navegador con la sesión ficticia de Ana ya guardada) con exactamente:
```json
{ "cookies": [], "origins": [ { "origin": "http://localhost:4174", "localStorage": [ { "name": "sesion", "value": "{\"accountId\":\"ANA_ID\",\"name\":\"Ana\",\"email\":\"ana@ejemplo.es\",\"method\":\"password\",\"since\":\"2026-11-11T08:00:00.000Z\"}" } ] } ] }
```
  donde `ANA_ID` es el UUID de `MEMBER_IDS['member-ana']`: para saberlo, ejecuta `grep -n "member-ana" prototype/src/core/ids.ts` y cópialo tal cual.
- En `playwright.config.ts`, dentro de `use`, añade `storageState: 'e2e/sesion.json'` (así las pruebas existentes arrancan ya dentro de la app).
- Crea `prototype/e2e/acceso.spec.ts` que empiece con `test.use({ storageState: { cookies: [], origins: [] } })` (sin sesión) y compruebe:
  1. Al abrir `/` se ve el encabezado «Entra en tu hogar».
  2. Entrar con `ana@ejemplo.es` y `una casa tranquila` (campos por etiqueta «Correo» y «Contraseña») y el botón «Entrar» lleva a la app: se ve el encabezado «Hoy».
  3. Contraseña incorrecta → se ve «Correo o contraseña incorrectos.» y sigue en el acceso.
  4. «Recibir un código por correo» → escribir el correo → «Enviar el código» → leer el código del texto «Modo de prueba: el código es NNNNNN» → escribirlo en «Código» → «Entrar» → se ve «Hoy».
  5. Ya dentro, abrir Ajustes con el botón cuyo nombre contiene «Abrir ajustes», pulsar «Cerrar sesión» y volver a ver «Entra en tu hogar».

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run build 2>&1 | tail -20`, `npm --prefix prototype run lint 2>&1 | tail -10` y `npm --prefix prototype run e2e -- --project=chromium --reporter=line 2>&1 | tail -30`. Si una prueba antigua falla por la sesión, revisa que `storageState` está bien; **no relajes pruebas**.
