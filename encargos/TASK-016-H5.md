# TASK-016 (H5) · Sección «Hogar» en Ajustes: personas, invitar, roles y salir

Actúas como **agente de frontend**. Crea `prototype/src/screens/HouseholdSection.tsx` y cambia solo dos líneas de `prototype/src/screens/AjustesScreen.tsx`. Lee solo: `prototype/src/state/householdApi.ts` (líneas 1-20), `prototype/src/ui/ListRow/ListRow.tsx` (líneas 1-24), `prototype/src/ui/GroupedSection/GroupedSection.tsx`, `prototype/src/ui/Sheet/Sheet.tsx` (props) y las líneas 70-100 de `AjustesScreen.tsx`. **No crees CSS nuevo**: usa las clases que ya existen (`hint`, `danger-text`, `form-error`).

## Lo que ya existe
```ts
import { HOUSEHOLD, ME, REMOTE, syncNow } from '../state/store'   // HOUSEHOLD = { id, name, role: 'admin'|'adult'|'minor', real: boolean }
import { createHouseholdApi, type Member } from '../state/householdApi'  // ApiResult<T> = { ok: true; data } | { ok: false; code; error }
import { saveActiveHousehold, clearActiveHousehold } from '../state/household'
import { GroupedSection, ListRow, Sheet } from '../ui'
```

## `HouseholdSection.tsx`
`export function HouseholdSection()`. Si `!HOUSEHOLD.real` devuelve `null` (la demo sin servidor no la muestra).
- `const api = useMemo(() => createHouseholdApi({ baseUrl: import.meta.env.VITE_SYNC_URL ?? '' }), [])`.
- Estado: `members: Member[] | null`, `invitations` (array o `null`), `error: string`, `busy: boolean`, `link: string | null` (enlace recién creado), `editing: Member | null` (persona cuyo rol se cambia).
- `load()` pide `api.members(HOUSEHOLD.id)` y, si `HOUSEHOLD.role === 'admin'`, `api.invitations(HOUSEHOLD.id)`. Se llama en un `useEffect` al montar. Si falla, `error = r.error`.
- `const isAdmin = HOUSEHOLD.role === 'admin'`.

Render (en este orden):
1. `<GroupedSection header="Personas del hogar" area="ajustes">`:
   - Mientras `members === null`: `<ListRow title="Cargando…" />`.
   - Una fila por persona: `title` = nombre (+ `' (tú)'` si `m.accountId === ME`), `subtitle` = `ROLE[m.role]` con `const ROLE = { admin: 'Administra el hogar', adult: 'Adulto', minor: 'Menor' }`. Si `isAdmin` y no es `ME`: `onClick={() => setEditing(m)}`.
   - Si `isAdmin`: una última fila `title="Invitar a alguien"` con `onClick={invite}`.
2. Si `link`: un `<p className="hint" role="status">` con «Enlace de invitación (caduca en 7 días y sirve una vez): » y el enlace en `<code>`; debajo dos botones de texto (`<button type="button" className="alink">`): «Copiar enlace» → `navigator.clipboard.writeText(link)` y cambia el texto a «Copiado» 2 s; y, solo si existe `navigator.share`, «Compartir» → `navigator.share({ title: \`Únete a ${HOUSEHOLD.name}\`, url: link })` (ignora el error si la persona cancela).
3. Si `isAdmin` y hay invitaciones vigentes: `<GroupedSection header="Invitaciones pendientes" area="ajustes">` con una fila por invitación: `title` = «Invitación como adulto» o «como administrador» según `role`, `subtitle` = «Caduca el » + fecha en `toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })`, y `trailing` = botón de texto «Anular» → `api.revoke` y `load()`.
4. Fila de salir, en su propio `<GroupedSection area="ajustes">`: `<ListRow title={<span className="danger-text">Salir de {HOUSEHOLD.name}</span>} onClick={leave} />`.
5. `error` → `<p className="hint form-error" role="alert">{error}</p>`.

Acciones:
- `invite`: `api.invite(HOUSEHOLD.id, 'adult')` → si ok, `setLink(r.data.url)` y `load()`; si no, `error`.
- `leave`: `confirm(\`¿Salir de ${HOUSEHOLD.name}? Dejarás de ver sus tareas, menú, compra y agenda.\`)`; si acepta → `api.remove(HOUSEHOLD.id, ME)`; si ok → `clearActiveHousehold(); location.reload()`; si no → `error` (p. ej. el texto de `LAST_ADMIN`).
- Hoja de rol: `<Sheet open={!!editing} title={editing?.name ?? ''} onCancel={() => setEditing(null)} …>` con dos filas seleccionables «Adulto» y «Administra el hogar» (`ListRow` con `checked` y `onCheck`) y una fila `danger-text` «Quitar del hogar». Elegir un rol → `api.setRole(HOUSEHOLD.id, editing.accountId, role)`; quitar → `confirm(\`¿Quitar a ${editing.name} del hogar?\`)` y `api.remove(...)`. Tras cualquier acción correcta: `setEditing(null)`, `load()` y `void syncNow()`. Si falla: muestra `r.error` dentro de la hoja con `<p className="hint form-error" role="alert">`. Revisa en `Sheet.tsx` qué props pide (`onConfirm`, `confirmLabel`…) y usa las mínimas; si `onConfirm` es obligatoria, pásale la de cerrar.
- `busy` desactiva los botones mientras hay una petición.

## `AjustesScreen.tsx` (solo dos cambios)
1. `<LargeTitleHeader eyebrow="Hogar Ana" title="Ajustes" />` → `<LargeTitleHeader eyebrow={HOUSEHOLD.name} title="Ajustes" />` (añade `HOUSEHOLD` al import de `'../state/store'`).
2. Justo después del `</GroupedSection>` de «Cuenta», añade `<HouseholdSection />` (importado de `'./HouseholdSection'`).

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run build 2>&1 | tail -20`, `npm --prefix prototype run lint 2>&1 | tail -10` y `npm --prefix prototype run e2e -- --project=chromium --reporter=line 2>&1 | tail -15`. **No relajes pruebas.**
