# Servidor — TASK-004 S1

## Decisiones de este bloque

- **Node 24 + TypeScript directo.** Se ejecuta con `node src/server.ts`, sin paso de compilación. Solo sintaxis que Node puede quitar: nada de `enum` ni `namespace`. Tipos con `tsc --noEmit`.
- **HTTP:** Fastify. **Base de datos:** PostgreSQL; en desarrollo y pruebas `@electric-sql/pglite` (Postgres en proceso, sin servidor). La conexión se abstrae en `src/db.ts` para poder cambiar a `pg` en producción.
- **Identidad ficticia:** cabecera `x-test-account` con el UUID de `contracts/fixtures/cuentas.md`. Solo se acepta si `NODE_ENV !== 'production'`; en producción el arranque falla si no hay proveedor de identidad (DEC-06 pendiente).
