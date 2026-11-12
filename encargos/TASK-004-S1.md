# TASK-004 (S1) · Esqueleto del servicio

Actúas como **agente de backend**. Trabajo con datos e identidades **ficticias**; nada de cuentas reales. Escribe SOLO en `server/`. Lee `reviews/stack.md` (sección 4), `contracts/README.md` y `ARCHITECTURE.md` (tabla de «Datos», solo las filas de cuenta/hogar/membresía y mutación/recibo).

## Decisiones de este bloque (provisionales, anótalas en `server/README.md`)
- Node 24 ejecutando TypeScript directamente (`node src/server.ts`, sin paso de compilación; usa solo sintaxis que Node puede quitar: nada de `enum` ni `namespace`). Tipos con `tsc --noEmit`.
- HTTP: `fastify`. Base de datos: PostgreSQL; en desarrollo y pruebas `@electric-sql/pglite` (Postgres en proceso, sin servidor). La conexión se abstrae en `src/db.ts` para poder cambiar a `pg` en producción.
- Identidad ficticia: cabecera `x-test-account` con el UUID de una cuenta de `contracts/fixtures/cuentas.md`. Solo se acepta si `NODE_ENV !== 'production'`; en producción el arranque falla si no hay proveedor de identidad (`DEC-06` pendiente).

## Qué crear
1. `server/package.json` (`type: module`; scripts `start`, `dev` con `--watch`, `test` = `node --test`, `typecheck` = `tsc --noEmit`); dependencias `fastify`, `@electric-sql/pglite`, `ajv`, `ajv-formats`; dev `typescript`, `@types/node`. `tsconfig.json` con `noEmit`, `allowImportingTsExtensions`, `verbatimModuleSyntax`, `strict`. Ejecuta `npm install`.
2. `server/migrations/001_base.sql`: tablas `accounts` (id uuid pk, display_name, is_minor bool), `households` (id, name), `memberships` (account_id, household_id, role text check in ('admin','adult','minor'), unique(account_id, household_id)), `entities` (id uuid pk, household_id, type text, version int not null, data jsonb, deleted bool default false), `receipts` (operation_id uuid pk, account_id, device_id, payload_hash text, result jsonb, created_at timestamptz default now()), `changes` (seq bigserial pk, household_id, entity_id, type, version, kind text check in ('upsert','removed')).
3. `server/src/db.ts`: `openDb({ dataDir? })` que crea PGlite (en memoria si no hay `dataDir`), aplica las migraciones en orden (tabla `schema_migrations`) y devuelve `{ query, transaction, close }`.
4. `server/src/seed.ts`: crea las cuentas ficticias (Ana, Bruno, Leo, Nora, Carla) con los UUID de `contracts/fixtures/cuentas.md`, el «Hogar Ana» con Ana y Bruno `admin`, Leo `adult`, Nora `minor`; Carla en otro hogar.
5. `server/src/app.ts`: `buildApp({ db })` → Fastify con `GET /health` (`{ ok: true, version }`) y un hook que resuelve la cuenta desde `x-test-account` y responde `401 { code: 'UNAUTHENTICATED' }` si falta o no existe (salvo en `/health`). `GET /me` devuelve la cuenta y sus membresías.
6. `server/src/server.ts`: arranca en el puerto `PORT` (por defecto 8787) con datos en memoria y semilla.
7. `server/test/app.test.ts` (node:test, `app.inject`): health; `/me` sin cabecera → 401; `/me` como Ana → hogar con rol admin; `/me` como Carla → no ve el Hogar Ana.

Ejecuta `npm test` y `npm run typecheck` en `server/` hasta que pasen.
