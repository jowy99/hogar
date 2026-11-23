# TASK-022 (H3) · Unirse con enlace o código, y elegir hogar

## 1. `prototype/src/screens/HouseholdSetup.tsx`
Lee el archivo entero (es corto). `KINSHIP_LABEL`, `Kinship`, `MyRequest` y la API están en `../state/householdApi`.
- Nuevas props opcionales: `isMinor?: boolean` y `onCancel?: () => void`. Si hay `onCancel`, el pie muestra además un botón `alink` «Volver a mis hogares».
- En `choose`: si `isMinor`, no se muestra «Crear un hogar». El segundo botón pasa a «Tengo un enlace o un código». Encima de los botones, las solicitudes propias (componente nuevo `MyRequests`, abajo).
- `Join`: el campo acepta enlace o código. Etiqueta «Enlace o código», texto de cabecera «Con un enlace entras directamente. Con un código, quien administra el hogar tiene que aceptarte.». Al enviar, normaliza el texto: si quitando espacios y guiones tiene 12 caracteres `[2-9A-HJ-NP-TV-Za-hj-np-tv-z]` y no contiene «invitacion=», es un código → pasa al paso «pedir entrada» SIN llamar al servidor; si no, sigue como hoy (preview del enlace).
- Paso de aceptar enlace (cuando hay `preview`): añade `<KinshipField>` (abajo) y llama a `api.accept(token, kinship)`.
- Paso «pedir entrada» (código): título «Pedir entrada», `<KinshipField>`, y si no es menor un `fieldset className="aage"` con legend «Quiero entrar como» y radios «Persona adulta» (adult, por defecto) y «Menor» (minor). Botón «Enviar solicitud» → `api.requestJoin(codigo, kinship, isMinor ? 'minor' : role)`. Si va bien, vuelve a `choose` y recarga `MyRequests`. Si falla, muestra `r.error` y deja volver atrás.
- `KinshipField`: `<Field label="¿Qué relación tienes con este hogar?" id=…><select>` con las opciones de `KINSHIP_LABEL`; valor inicial `relative`.
- `MyRequests({ api, onAccepted })`: al montar y cada 15 s (con `setInterval`, y al volver la pestaña a estar visible) pide `api.myRequests()`. Para cada una muestra un `<p className="anotice">`: pending «Solicitud enviada. Falta que la acepten.» con un botón `alink` «Cancelar» (`api.cancelRequest`); rejected «No han aceptado tu solicitud.»; expired «Tu solicitud ha caducado.». Las `accepted` llaman a `onAccepted(household)` UNA vez (la primera que tenga `household`). Limpia el intervalo al desmontar.
- Al aceptarse: `onReady()` (la app vuelve a decidir dónde entrar). No guardes el hogar a mano en ese caso.

## 2. `prototype/src/screens/HouseholdChooser.tsx` (nuevo)
```ts
export function HouseholdChooser({ households, onPick, onAnother, onSignOut }: { households: EntryHousehold[]; onPick: (h: EntryHousehold) => void; onAnother: () => void; onSignOut: () => void })
```
(`EntryHousehold` de `../core/entry`.) Con `AuthLayout`: título «¿En qué hogar entras?», lista `<ul className="hpick">` de botones `<button className="hpick-b">` con un círculo con la inicial (`<span className="home-av" aria-hidden="true">`), el nombre en `<b>` y el rol en `<small>` (admin «Administras este hogar», adult «Persona adulta», minor «Menor»). Debajo, `abtn ghost` «Crear o unirme a otro hogar» y en el pie «Cerrar sesión».
En `AuthScreen.css`, al final: `.hpick{list-style:none;margin:0;padding:0;display:grid;gap:var(--sp-2)}.hpick-b{width:100%;display:grid;grid-template-columns:auto 1fr;column-gap:var(--sp-3);align-items:center;text-align:left;padding:var(--sp-3);min-height:64px;border:1px solid var(--line);border-radius:var(--radius-sm);background:var(--surface);color:var(--fg)}.hpick-b:hover{border-color:var(--accent)}.hpick-b .home-av{grid-row:1/3}.hpick-b small{color:var(--muted)}`

Comprueba con `npm --prefix prototype run check`. Si una prueba falla, corrige el código, nunca la aserción. Resume en 5 líneas.
