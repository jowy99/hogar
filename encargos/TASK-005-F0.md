# TASK-005 (F0) · Plan de integración del cliente con el servidor

Actúas como **agente de frontend**. Escribe SOLO `reviews/client-local.md` (español de España, frases cortas). No cambies código. No inventes: cita archivo y línea de cada diferencia.

Lee (de uno en uno, solo lo necesario): `prototype/src/core/model.ts`, `prototype/src/core/sync/adapter.ts`, `prototype/src/core/sync/engine.ts` (solo las funciones exportadas), las líneas 1-20 y 95-145 de `prototype/src/state/store.ts`, `contracts/types/operation.d.ts`, `contracts/types/op-result.d.ts`, `contracts/types/pull-response.d.ts`, `contracts/types/member-profile.d.ts` y la tabla de rutas de `reviews/service-sync.md`.

## Contenido
1. **Diferencias entre el prototipo y el contrato** (tabla `Tema`, `Prototipo (archivo:línea)`, `Contrato`, `Cambio propuesto`). Como mínimo:
   - Identificadores no UUID (`SCOPE = 'hogar-ana'`, ids de fixtures como `task-lunes-1`).
   - `OpResult` con `kind` frente a `status`.
   - Códigos de rechazo (`MISSING_DEPENDENCY` frente a `NOT_FOUND` y `VALIDATION_FAILED`).
   - Forma de `current` en un conflicto (`Entity` frente a `{ version, data }`).
   - Fotos como entidad `attachment` con operación frente a las rutas `/attachments`.
   - Roles en español (`adulto`, `menor`) frente a `admin|adult|minor`.
   - No hay `pull` en el motor de sincronización.
   - No hay perfil de comensal (`memberProfile`).
2. **Plan por bloques** (lista numerada; cada bloque con su prueba de aceptación):
   - F1 alinear el modelo con `contracts/types` con migración de IndexedDB (sin perder datos ni la cola);
   - F2 `httpAdapter` (push) con URL configurable y el adaptador simulado para pruebas;
   - F3 pull con cursor, `removed` (`deleted`/`revoked`) y `cursorExpired`;
   - F4 subida de fotos en dos pasos (reservar y subir) con reintento;
   - F5 caducidad de 30 días de la copia local (Q-16);
   - F6 pantalla de perfil (restricciones y gustos).
3. **Requisitos del servidor** que faltan para conectar (por ejemplo CORS para el origen de la PWA) como peticiones `FE→BE`.
4. **Entrega**: tarea `TASK-005`, resultado «plan documental», siguiente responsable.
