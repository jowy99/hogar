# TASK-004 (S4) · GET /sync/pull (lectura incremental, CON-02)

Actúas como **agente de backend**. Escribe SOLO en `server/`. Lee `CONTRACTS.md` (CON-02, segundo párrafo), `contracts/schemas/pull-response.json`, `server/src/access.ts`, `server/src/sync/push.ts` (cómo se escriben las filas de `changes`), `server/src/schemas.ts` (usa `validator('pull-response.json')`) y `server/test/permissions.test.ts` (copia su estilo). Node ejecuta TypeScript sin compilar: nada de `enum`, `namespace` ni `import x = require()`.

## Ruta `GET /sync/pull?householdId=<uuid>&deviceId=<texto>&cursor=<opaco>`
- Si la cuenta no es miembro del hogar → **404 `{ code: 'NOT_FOUND' }`**. El cliente lo interpreta como acceso retirado y purga su copia (caso P-08).
- **Cursor opaco**: `base64url` de `{"a": accountId, "d": deviceId, "s": seq}`. Si el cursor no se puede leer, o su cuenta o dispositivo no coinciden con la petición → 400 `{ code: 'VALIDATION_FAILED' }`.
- **Sin cursor** (copia inicial): `changes` = todas las entidades no borradas del hogar que `canSee` permite a la cuenta, con su versión y `data`; `removed` = []; `cursorExpired` = false; `cursor` = el `seq` máximo actual.
- **Con cursor**: recorre las filas de `changes` con `seq > s` del hogar en orden, quedándote con la última por entidad:
  - entidad borrada → `removed` con `reason: 'deleted'`;
  - entidad visible → `changes` con la versión y `data` actuales;
  - entidad que existe pero ya no es visible → `removed` con `reason: 'revoked'`, solo `entityType` y `entityId`, sin datos.
- **Cursor caducado**: si `s` es menor que `MIN_SEQ` (configurable en `buildApp({ db, minRetainedSeq? })`, por defecto 0), responde como la copia inicial pero con `cursorExpired: true`. Así el cliente sustituye su copia y conserva sus operaciones pendientes, como pide CON-02.
- Toda respuesta 200 debe validar contra `pull-response.json`.

## Pruebas `server/test/pull.test.ts` (los datos se siembran con `POST /sync/push` como Ana)
1. Copia inicial de Ana: incluye una tarea creada y el evento «Dentista de Nora».
2. Copia inicial de Nora: **no** incluye el evento del dentista (audiencia Ana y Leo, caso P-06).
3. Incremental: con el cursor de Ana, se crea otra tarea y un nuevo pull devuelve solo esa tarea.
4. Borrado: Ana borra la tarea y el pull incremental devuelve `removed` con `deleted`.
5. Revocación por audiencia: evento visible para el hogar, Leo hace pull; Ana actualiza el evento con `excluded: [Leo]`; el pull incremental de Leo devuelve `removed` con `revoked` y sin datos.
6. Cursor de Ana usado con la cabecera de Leo → 400.
7. Carla con el Hogar Ana → 404.
8. Con `minRetainedSeq` alto, el pull con cursor antiguo devuelve `cursorExpired: true` y la copia completa.

Ejecuta `npm test` y `npm run typecheck` en `server/` hasta que pasen todas (las anteriores también).
