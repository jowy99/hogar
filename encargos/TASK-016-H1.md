# TASK-016 (H1) · Datos de hogares, invitaciones y miembros

Actúas como **agente de backend**. Crea SOLO `server/src/households/store.ts` y `server/test/households-store.test.ts`. Lee solo `server/migrations/005_households.sql`, las líneas 1-30 de `server/migrations/001_base.sql` y las 40 primeras de `server/test/auth-store.test.ts` (modelo de pruebas). **Si una prueba falla, corrige el código, nunca la aserción.**

## Tablas (ya existen)
- `households (id, name, created_by, created_at)`
- `memberships (account_id, household_id, role)` — `role` ∈ `admin|adult|minor`, único `(account_id, household_id)`
- `accounts (id, display_name, is_minor)`
- `invitations (id, household_id, role, token_hash, created_by, created_at, expires_at, accepted_by, accepted_at, revoked_at)`

## Código
```ts
import { randomToken, sha256Hex } from '../auth/crypto.ts'
type Db = { query: (text: string, params?: unknown[]) => Promise<unknown[]>; transaction?: <T>(fn: (tx: { query: Db['query'] }) => Promise<T>) => Promise<T> }
export type Role = 'admin' | 'adult' | 'minor'
```
Todas las consultas con parámetros `$1, $2…`; **nunca** concatenes valores en el SQL.

1. `createHousehold(db, { accountId, name }): Promise<{ id: string; name: string }>` — en una transacción (`db.transaction` si existe; si no, consultas seguidas): inserta el hogar con `created_by = accountId` y la membresía `admin`.
2. `countCreatedBy(db, accountId): Promise<number>` — hogares con `created_by = accountId`.
3. `roleIn(db, accountId, householdId): Promise<Role | null>`.
4. `listMembers(db, householdId): Promise<{ accountId: string; name: string; role: Role }[]>` — une `memberships` con `accounts` (`display_name` → `name`), ordenado por `name`.
5. `renameHousehold(db, householdId, name): Promise<{ id: string; name: string }>`.
6. `createInvitation(db, { householdId, role, createdBy, ttlMs }): Promise<{ id: string; token: string; role: 'admin' | 'adult'; expiresAt: Date }>` — `token = randomToken()`; guarda solo `sha256Hex(token)`.
7. `countInvitationsSince(db, householdId, since: Date): Promise<number>`.
8. `listInvitations(db, householdId)` → las vigentes (no aceptadas, no revocadas, sin caducar): `{ id, role, expiresAt: Date, createdBy: string }[]`, más recientes primero.
9. `revokeInvitation(db, householdId, invitationId): Promise<boolean>` — `UPDATE … SET revoked_at = now() WHERE id = $1 AND household_id = $2 AND accepted_at IS NULL AND revoked_at IS NULL RETURNING id`; `true` si cambió una fila.
10. `previewInvitation(db, token)` → `{ householdId, householdName, invitedBy (display_name de created_by), role } | null` si está vigente.
11. `acceptInvitation(db, { token, accountId }): Promise<{ ok: true; household: { id, name }; role } | { ok: false; reason: 'INVALID' | 'ALREADY_MEMBER' }>` —
    - Primero busca la invitación vigente por hash; si no hay → `INVALID`.
    - Si la cuenta ya es miembro de ese hogar → `ALREADY_MEMBER` **sin gastar** la invitación.
    - Consume la invitación **en una sola sentencia**: `UPDATE invitations SET accepted_by = $2, accepted_at = now() WHERE token_hash = $1 AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at > now() RETURNING household_id, role`; si no devuelve fila → `INVALID` (otra persona la usó a la vez). Después inserta la membresía.
12. `setRole(db, householdId, accountId, role: 'admin' | 'adult'): Promise<'OK' | 'NOT_FOUND' | 'LAST_ADMIN'>` — si la cuenta es el único `admin` y el nuevo rol no es `admin` → `LAST_ADMIN`.
13. `removeMember(db, householdId, accountId): Promise<'OK' | 'NOT_FOUND' | 'LAST_ADMIN'>` — si es el único `admin` → `LAST_ADMIN`; si no, borra la membresía.

## Pruebas (una por punto, con `openDb()` y `seed(db)` como en `auth-store.test.ts`; crea cuentas con `INSERT INTO accounts (id, display_name, is_minor) VALUES (gen_random_uuid(), 'Nombre', false) RETURNING id`)
1. `createHousehold` deja a la cuenta como `admin` y `countCreatedBy` = 1.
2. `listMembers` devuelve nombre y rol.
3. `createInvitation` no guarda el token en claro (`SELECT token_hash` ≠ token y no lo contiene).
4. `previewInvitation` con el token → nombre del hogar, quien invita y rol; con un token inventado → `null`.
5. `acceptInvitation` añade la membresía con el rol de la invitación; reusar el token → `INVALID`.
6. Dos `acceptInvitation` simultáneas (`Promise.all`) con el mismo token y cuentas distintas → exactamente una `ok: true`.
7. Aceptar siendo ya miembro → `ALREADY_MEMBER` y la invitación sigue valiendo para otra cuenta.
8. Invitación revocada o caducada (`ttlMs: -1000`) → `INVALID`; `listInvitations` no la incluye.
9. `setRole` del único admin a `adult` → `LAST_ADMIN`; con dos admins → `OK`.
10. `removeMember` del único admin → `LAST_ADMIN`; de un adulto → `OK` y ya no está en `listMembers`.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix server test 2>&1 | tail -30` y `npm --prefix server run typecheck 2>&1 | tail -10`.
