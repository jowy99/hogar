# TASK-022 (H2) · Pantalla «Completa tu cuenta»

UN archivo nuevo: `prototype/src/screens/AccountSetup.tsx`. Imita el estilo de `prototype/src/screens/HouseholdSetup.tsx` (lee sus líneas 1-85: `AuthLayout`, `Field`, clases `ahead`, `aform`, `abtn`, `alink`, `afoot`).

```ts
export function AccountSetup({ api, name, onDone, onSignOut }: { api: HouseholdApi; name: string; onDone: () => void; onSignOut: () => void })
```
- Título «Completa tu cuenta», texto «Tu nombre de usuario es único: así nadie te confunde con otra persona.»
- Campo «Nombre de usuario» con un «@» fijo delante (`<span className="aat" aria-hidden="true">@</span>` dentro de un `<div className="aatw">`), `autoComplete="username"`, `autoCapitalize="none"`, `spellCheck={false}`, `maxLength={20}`. Valor inicial `suggestUsername(name)` de `../core/entry`. Al escribir se pasa a minúsculas y se quita un «@» inicial. Pista: «De 3 a 20 letras sin tilde, números o guion bajo.»
- 400 ms después de dejar de escribir, si `usernameShape(u)`, llama a `api.usernameAvailable(u)` y muestra con `role="status"`: «@x está libre.» o «@x no está disponible.». Descarta respuestas antiguas. Si la llamada falla, no muestra nada.
- `<fieldset className="aage"><legend>Tu edad</legend>` con dos radios: «Tengo 18 años o más» (adult) y «Tengo entre 14 y 17 años» (teen). Debajo, el texto `afield-hint`: «Si tienes menos de 14 años no puedes crear una cuenta: pide a una persona adulta de tu casa que te añada.»
- Botón «Continuar». Valida: forma del nombre («Usa de 3 a 20 letras sin tilde, números o guion bajo, empezando por letra.»), edad («Elige tu edad.»). Llama a `api.complete(u, ageBand)`; si falla muestra `r.error` en el campo del nombre; si `r.code === 'ALREADY_COMPLETE'` llama a `onDone()`. Si va bien, `onDone()`. Mientras, el botón dice «Guardando…» y está desactivado.
- Pie: «Cerrar sesión» como en HouseholdSetup.

En `prototype/src/screens/AuthScreen.css`, al final:
```css
.aatw{position:relative}.aatw .aat{position:absolute;left:16px;top:50%;translate:0 -50%;color:var(--muted);pointer-events:none}.aatw input{padding-left:36px!important}
.aage{border:0;margin:0;padding:0;display:grid;gap:var(--sp-1);min-width:0}
.aage legend{padding:0 0 var(--sp-1);font-weight:600;font-size:15px}
.aage label{display:flex;align-items:center;gap:var(--sp-3);min-height:44px;cursor:pointer}
.aage input{width:20px;height:20px;margin:0;flex:none}
```
Comprueba con `npm --prefix prototype run check`. Resume en 4 líneas.
