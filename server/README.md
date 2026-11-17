# Servidor — TASK-004 S1

## Decisiones de este bloque

- **Node 24 + TypeScript directo.** Se ejecuta con `node src/server.ts`, sin paso de compilación. Solo sintaxis que Node puede quitar: nada de `enum` ni `namespace`. Tipos con `tsc --noEmit`.
- **HTTP:** Fastify. **Base de datos:** PostgreSQL; en desarrollo y pruebas `@electric-sql/pglite` (Postgres en proceso, sin servidor). La conexión se abstrae en `src/db.ts` para poder cambiar a `pg` en producción.
- **Identidad ficticia:** cabecera `x-test-account` con el UUID de `contracts/fixtures/cuentas.md`. Solo se acepta si `NODE_ENV !== 'production'`; en producción el arranque falla si no hay proveedor de identidad (DEC-06 pendiente).

## Riesgo conocido · lectura incremental
`GET /sync/pull` devuelve `removed` con `reason: 'revoked'` (solo tipo e id, sin datos) para cualquier entidad que cambie y ya no sea visible para la cuenta. Como el servidor no guarda qué vio cada dispositivo, también lo hace con entidades que esa cuenta nunca vio: deja ver que existe algo nuevo que no puede leer (el identificador y el momento), aunque no su contenido. Para cerrarlo hace falta registrar lo entregado a cada dispositivo o comparar con la audiencia anterior en la fila de `changes`. Se revisará en `TASK-009`.

## Configuración

| Variable | Uso | Por defecto |
| --- | --- | --- |
| `CORS_ORIGINS` | Orígenes de la PWA admitidos, separados por comas. | `http://localhost:5173,http://localhost:4173` |
| `LOG` | `1` activa el registro de peticiones. | desactivado |

## Arranque local

```bash
ALLOW_TEST_IDENTITY=1 npm start
```

El servidor escucha solo en `127.0.0.1`. Usa `HOST=0.0.0.0` si necesitas acceder desde otro dispositivo en una red de confianza (por ejemplo, probar desde el móvil).

**No se debe publicar** este servidor hasta tener un proveedor de identidad real (DEC-06).
