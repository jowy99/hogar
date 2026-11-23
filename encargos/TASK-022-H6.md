# TASK-022 (H6) · Sección «Hogar» en Ajustes: códigos, solicitudes y parentesco

UN archivo: `prototype/src/screens/HouseholdSection.tsx` (léelo entero) y una clase en `prototype/src/screens/AuthScreen.css`. `KINSHIP_LABEL`, `JoinRequest` y la API (`createCode`, `joinRequests`, `decide`, `invite`, `invitations`) están en `../state/householdApi`.

1. Roles: `const ROLE = { admin: 'Administra el hogar', adult: 'Adulto', minor: 'Menor' }` ya existe. En la lista de personas, el subtítulo pasa a `[ROLE[m.role], m.kinship && KINSHIP_LABEL[m.kinship]].filter(Boolean).join(' · ')` y el título a `nombre (tú)` + ` @usuario` si lo tiene: `${m.name}${m.username ? ` @${m.username}` : ''}`.
2. Sustituye «Invitar a alguien» por dos filas para administradores:
   - «Invitar con un enlace», subtítulo «Entra directamente; sirve una vez y caduca en 7 días». Al pulsar, despliega debajo tres botones `chip` para el permiso (Adulto, Menor, Administra el hogar) y al elegir uno llama a `api.invite(HOUSEHOLD.id, rol)`.
   - «Invitar con un código», subtítulo «Tendrás que aceptar a quien lo use; sirve una vez y caduca en 48 horas». Al pulsar llama a `api.createCode(HOUSEHOLD.id)` y muestra el código con `<output className="hcode">` (letra grande), más «Copiar código» y «Compartir» como ya se hace con el enlace.
3. Solicitudes (solo admin): `GroupedSection header="Quieren entrar"` encima de las personas, si hay. Por cada una: título `nombre @usuario`, subtítulo `${KINSHIP_LABEL[r.kinship]} · pide entrar como ${r.proposedRole === 'minor' ? 'menor' : 'persona adulta'}` y, si `r.isMinor`, ` · declara entre 14 y 17 años`. A la derecha (`trailing`) «Aceptar» y «Rechazar» (`TextButton`). «Aceptar» abre una `Sheet` titulada con el nombre, el texto «Comprueba que conoces a esta persona antes de aceptarla.», dos botones `rep-opt`-radio (Adulto / Menor; preseleccionado `proposedRole`; si `isMinor`, solo Menor) y confirmar «Aceptar». «Rechazar» pide `confirm('¿Rechazar a X?')`. Tras decidir: `load()` y `void syncNow()`. Los errores se muestran en el `error` existente.
   Pide las solicitudes en `load()` y además cada 20 s mientras la sección está montada, y al volver la pestaña a estar visible.
4. Invitaciones pendientes: título `Código` o `Enlace como X` según `inv.kind`.
5. En la hoja de cambiar rol añade la opción «Menor».
6. `AuthScreen.css`, al final: `.hcode{display:block;font:700 26px/1.3 var(--num);letter-spacing:.08em;margin:var(--sp-2) 0;user-select:all;overflow-wrap:anywhere}`.

Comprueba con `npm --prefix prototype run check`. Si una prueba falla, corrige el código, nunca la aserción. Resume en 4 líneas.
