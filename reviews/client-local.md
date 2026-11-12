# TASK-005 · Plan de integración del cliente con el servidor

## 1. Diferencias entre el prototipo y el contrato

### 1.1 Identificadores no UUID

| Tema | Prototipo (archivo:línea) | Contrato | Cambio propuesto |
|------|---------------------------|----------|------------------|
| `scopeId` | `prototype/src/state/store.ts:12` usa `'hogar-ana'` (string legible). | `contracts/types/operation.d.ts` y `CONTRACTS.md` exigen `scopeId` UUID. | Generar un UUID por hogar al arrancar y guardarlo en `meta`. Migrar colas con `scopeId` antiguo a nuevo. |
| `entityId` | `prototype/src/core/model.ts:13-68` y `store.ts:116` usan `crypto.randomUUID()` en algunos sitios, pero los fixtures (p. ej. `task-lunes-1`) y las claves de `meta` (`conflict:${op.operationId}`) no son UUID. | `CONTRACTS.md` exige `entityId` UUID en todas las operaciones. | Convertir los fixtures a UUID. Las claves internas de `meta` (`conflict:${opId}`) no viajan al servidor y se quedan como están. |
| `operationId` | `prototype/src/core/operations.ts` (no leído, pero se construye con `crypto.randomUUID()` en los helpers). | Coincide (UUID). | Sin cambio. |

### 1.2 `OpResult`: campo `kind` frente a `status`

| Tema | Prototipo (archivo:línea) | Contrato | Cambio propuesto |
|------|---------------------------|----------|------------------|
| Campo discriminador | `prototype/src/core/model.ts:102-125` usa `kind: 'applied' | 'conflict' | 'rejected' | 'waiting_dependency'`. | `contracts/types/op-result.d.ts:5-24` usa `status: 'applied' | 'conflict' | 'rejected' | 'waiting_dependency'`. | Renombrar `kind` a `status` en `model.ts` y en todo el motor (`engine.ts:89,91,102`). |

### 1.3 Códigos de rechazo

| Tema | Prototipo (archivo:línea) | Contrato | Cambio propuesto |
|------|---------------------------|----------|------------------|
| `NOT_FOUND` y `VALIDATION_FAILED` | `contracts/types/op-result.d.ts:19-21` incluyen `'NOT_FOUND'` y `'VALIDATION_FAILED'`. | — | El prototipo (`model.ts:111-116`) no los tiene. Añadirlos a `RejectionCode`. |
| `ENTITY_NOT_FOUND` | `model.ts:114` usa `'ENTITY_NOT_FOUND'`. | `op-result.d.ts:18` usa `'ENTITY_NOT_FOUND'`. | Coincide. |
| `MISSING_DEPENDENCY` | `model.ts:113` usa `'MISSING_DEPENDENCY'`. | `op-result.d.ts` no lo incluye (solo `WaitingDependency` con `status: 'waiting_dependency'`). | Eliminar `'MISSING_DEPENDENCY'` de `RejectionCode`. El estado `'waiting_dependency'` ya cubre la situación. |

### 1.4 Forma de `current` en un conflicto

| Tema | Prototipo (archivo:línea) | Contrato | Cambio propuesto |
|------|---------------------------|----------|------------------|
| `current` en `OpConflict` | `model.ts:108` define `current: Entity` ({ type, data }). | `contracts/types/op-result.d.ts:11` define `current: {}`. `service-sync.md:26` devuelve `{ version, data }`. | Adaptar `current` a `{ version: number; data: {} }` para que coincida con el servidor. Actualizar `engine.ts:103` y `store.ts:102`. |

### 1.5 Fotos como entidad `attachment` con operación

| Tema | Prototipo (archivo:línea) | Contrato | Cambio propuesto |
|------|---------------------------|----------|------------------|
| Subida de fotos | `store.ts:133-138` guarda el Blob en IndexedDB directamente (`repo.addPhoto`). No hay operación de push ni reintento. | `contracts/types/operation.d.ts:7` incluye `'attachment'` en `entityType`. `CONTRACTS.md` describe reserva idempotente (`POST /attachments`) y subida con reintento (`PUT /attachments/:id/content`). | Implementar subida en dos pasos: reservar (`POST /attachments`) y subir (`PUT /attachments/:id/content`). Guardar estado en `meta` con reintento exponencial. |
| Ruta del servidor | No hay llamadas a `/attachments`. | `service-sync.md:16-18` define `POST /attachments`, `PUT /attachments/:id/content`, `GET /attachments/:id`. | Crear método `uploadAttachment` en el adaptador HTTP que llame a ambas rutas. |

### 1.6 Roles en español frente a inglés

| Tema | Prototipo (archivo:línea) | Contrato | Cambio propuesto |
|------|---------------------------|----------|------------------|
| `MemberRole` | `model.ts:3` define `'admin' | 'adulto' | 'menor'`. | `CONTRACTS.md` y `service-sync.md` usan `admin`, `adult`, `minor`. | Mantener `MemberRole` en español en el dominio del cliente. Mapear `'adulto' → 'adult'` y `'menor' → 'minor'` al enviar operaciones al servidor. |

### 1.7 No hay `pull` en el motor de sincronización

| Tema | Prototipo (archivo:línea) | Contrato | Cambio propuesto |
|------|---------------------------|----------|------------------|
| Motor de sync | `engine.ts:64-120` solo implementa `syncNow` con `push`. No hay función de `pull`. | `contracts/types/pull-response.d.ts` define la respuesta de pull con `changes`, `removed`, `cursor`, `cursorExpired`. `service-sync.md:14` describe `GET /sync/pull`. | Implementar `pullNow` en `engine.ts`. Almacena `changes` en `entities`, gestiona `removed` (razones `'deleted'` y `'revoked'`) y actualiza el cursor en `meta`. |

### 1.8 No hay perfil de comensal (`memberProfile`)

| Tema | Prototipo (archivo:línea) | Contrato | Cambio propuesto |
|------|---------------------------|----------|------------------|
| `entityType` | `model.ts:78-85` no incluye `memberProfile`. | `contracts/types/operation.d.ts:7` incluye `'memberProfile'` en `entityType`. `contracts/types/member-profile.d.ts` define la interfaz con `restrictions` y `tastes`. | Añadir `{ type: 'memberProfile'; data: MemberProfile }` a `Entity`. Añadir `MemberProfile` a `model.ts`. |
| Interfaz | No existe pantalla de perfil. | `SPEC.md:35` (Q-09) confirma restricciones y gustos. | Crear pantalla de perfil en `prototype/src/screens/Profile.tsx`. |

## 2. Plan por bloques

### F1 — Alinear el modelo con `contracts/types` y migrar IndexedDB

**Objetivo.** Actualizar `prototype/src/core/model.ts` para que los tipos coincidan con los contratos: `status` en lugar de `kind`, códigos de rechazo actualizados, `current: { version, data }` en conflictos, `memberProfile` como entidad y `Attachment` sin `status` en el contrato (o mantenerlo si el contrato lo acepta).

**Pasos.**
1. Renombrar `kind` a `status` en `OpApplied`, `OpConflict`, `OpRejected`, `OpWaitingDependency`.
2. Añadir `'NOT_FOUND'` y `'VALIDATION_FAILED'` a `RejectionCode`. Eliminar `'MISSING_DEPENDENCY'`.
3. Cambiar `current: Entity` a `current: { version: number; data: {} }` en `OpConflict`.
4. Añadir `MemberProfile` (desde `contracts/types/member-profile.d.ts`) y `{ type: 'memberProfile'; data: MemberProfile }` a `Entity`.
5. Actualizar `engine.ts` para usar `status` en lugar de `kind` (líneas 89, 91, 102).
6. Convertir IDs de fixtures a UUID y reasignar los `scopeId` de la cola guardada al UUID del hogar (migración de IndexedDB con prueba).

**Prueba de aceptación.** `npm run check` pasa (tipos + lint + tests). La PWA abre sin errores de tipo. Los datos de fixtures persisten tras recarga.

### F2 — `httpAdapter` (push) con URL configurable y adaptador simulado

**Objetivo.** Reemplazar `fakeAdapter` por un adaptador HTTP real que envíe operaciones a `POST /sync/push`.

**Pasos.**
1. Crear `prototype/src/core/sync/httpAdapter.ts` con `push(deviceId, ops)` que serialice a JSON y envíe a `${SYNC_URL}/sync/push`.
2. Hacer `SYNC_URL` configurable (constante de entorno o parámetro).
3. Mantener `fakeAdapter.ts` como adaptador para pruebas (no requiere red).
4. Actualizar `store.ts:143` para aceptar un adaptador configurable.

**Prueba de aceptación.** Con `fakeAdapter`, `syncNow()` no requiere red. Con `httpAdapter` apuntando al servidor local, una operación se aplica y devuelve `status: 'applied'`.

### F3 — Pull con cursor, `removed` y `cursorExpired`

**Objetivo.** Implementar `pullNow` en el motor de sincronización.

**Pasos.**
1. Añadir `pullNow(adapter, deviceId, householdId)` en `engine.ts`.
2. Llamar a `GET /sync/pull?householdId=&deviceId=&cursor=`.
3. Almacenar `changes` en IndexedDB (`entities`), actualizando versiones.
4. Gestionar `removed`: borrar entidades con `reason: 'deleted'`, marcar como revocadas las con `reason: 'revoked'` (ocultar de vistas, conservar cola).
5. Guardar `cursor` en `meta`. Si `cursorExpired`, cargar copia completa.
6. Ejecutar pull tras cada push exitoso.

**Prueba de aceptación.** Un cambio realizado en el servidor aparece en el cliente tras `pullNow`. Una entidad borrada se elimina localmente. Un cursor expirado dispara recarga completa.

### F4 — Subida de fotos en dos pasos con reintento

**Objetivo.** Sustituir el guardado directo de Blob por el flujo de reserva + subida del servidor.

**Pasos.**
1. Tras comprimir la imagen (`store.ts:134`), llamar `POST /attachments` vía `httpAdapter.reserveAttachment(recipeId)`.
2. Guardar el `attachmentId` y el Blob en `blobs` con estado `'reservado'`.
3. Llamar `PUT /attachments/:id/content` con el Blob.
4. Al confirmar, actualizar estado a `'disponible'`.
5. Reintentar ambos pasos con retroceso exponencial si fallan.
6. Las fotos pendientes sobreviven a reinicios (se recuperan desde `blobs` con estado `'reservado'`).

**Prueba de aceptación.** Una foto se reserva y se sube correctamente. Un reinicio intermedio no pierde la foto: se reanuda desde `'reservado'`.

### F5 — Caducidad de 30 días de la copia local (Q-16)

**Objetivo.** Si el dispositivo lleva más de 30 días sin una sincronización confirmada por el servidor, ocultar el contenido hasta volver a verificar. La cola de operaciones pendientes se conserva.

**Pasos.**
1. Guardar en `meta` la fecha del último pull correcto (`lastVerifiedAt`).
2. Al arrancar y al volver a primer plano, si han pasado más de 30 días, mostrar un estado «Conéctate para ver los datos del hogar» en lugar de las vistas.
3. Al recuperar conexión, hacer pull; si responde 404 (acceso retirado, P-08), purgar la copia del hogar; si responde bien, volver a mostrar los datos.
4. Las operaciones de `queue` nunca se borran por caducidad.

**Prueba de aceptación.** Con el reloj adelantado 31 días, las vistas muestran el aviso y la cola sigue intacta. Tras un pull correcto vuelven los datos; tras un 404 se purga la copia.

### F6 — Pantalla de perfil (restricciones y gustos)

**Objetivo.** Permitir ver y editar restricciones y gustos del comensal actual.

**Pasos.**
1. Crear `prototype/src/screens/Profile.tsx` con listas de `restrictions` y `tastes`.
2. Permitir añadir, editar y borrar entradas.
3. Guardar cambios como operación `update` de `memberProfile` vía `saveUpdate`.
4. Leer `memberProfile` desde el pull (no hace falta ruta propia: viaja como cualquier entidad).

**Prueba de aceptación.** Se añaden restricciones y gustos. Se persisten en IndexedDB y se envían en la cola de operaciones.

## 3. Requisitos del servidor que faltan para conectar (FE→BE)

Pull, cursor, `removed`, `cursorExpired`, reserva y subida de fotos y el perfil de comensal **ya existen** en `server/` (ver `reviews/service-sync.md`). El perfil viaja por push y pull como cualquier entidad.

| # | Requisito | Motivo |
|---|-----------|--------|
| FE→BE-1 | CORS para el origen de la PWA (`http://localhost:5173` y `4173` en desarrollo; el dominio de la PWA en producción), con la cabecera de identidad permitida. | `httpAdapter` hace `fetch` desde otro origen. |
| FE→BE-2 | Decidir qué hacer con las operaciones `attachment` del prototipo: el servidor guarda las fotos por `/attachments` y no necesita esa entidad. Propuesta: el cliente deja de encolar operaciones `attachment` y la receta referencia sus fotos por `attachmentId`. | Evitar dos caminos para la misma foto. |
| FE→BE-3 | Identidad real (DEC-06) antes de salir de pruebas: hoy solo existe la cabecera ficticia `x-test-account`. | El adaptador HTTP necesita una sesión. |

## 4. Entrega

- **Tarea:** `TASK-005`
- **Resultado:** plan documental — `reviews/client-local.md`
- **Archivo escrito:** `reviews/client-local.md`
- **Siguiente responsable:** frontend — implementación de F1 (alineación de modelos).

## 5. Cobertura de requisitos de TASK-005 (12-11-2026)

| REQ | Criterio (AC) | Estado | Evidencia | Falta |
|-----|---------------|--------|-----------|-------|
| REQ-01 | AC-01: Crear y completar una tarea fechada | Hecho | `NewTaskSheet.tsx:6-43` — formulario con título, día, hora, duración y responsable; `HoyScreen.tsx:41-66` — `TaskRow` con toggle de completado; `store.ts:137,140` — `toggleTask` y `addTask`; `TareasScreen.tsx:9-62` — lista de pendientes/hechas agrupada por responsable. | — |
| REQ-02 | AC-02: Guardar varias comidas y mover una | Parcial | `MenuScreen.tsx:6-40` — muestra comidas agrupadas por día; `HoyScreen.tsx:70-124` — vistas Día/Semana con comidas; `store.ts:167` — `updateMeal` para parchear una comida. | No hay UI para crear una comida nueva ni para arrastrar/mover una comida entre días. Solo existe `updateMeal` en el store pero la pantalla no lo expone. |
| REQ-03 | AC-03: Pasar de una a cuatro raciones recalcula la compra prevista, conserva lo añadido a mano y marca para revisar | Parcial | `CompraScreen.tsx` — lista con añadir, borrar y marcar comprado (`source: 'manual' | 'menu'` en el modelo); `RecetasScreen.tsx` — escalador de raciones solo en la vista de la receta. | La compra no se genera ni se recalcula desde las raciones de las comidas, y no hay estado «revisar» para un ingrediente dudoso. (Corregido a mano: el agente lo marcaba como hecho por el escalador de la receta.) |
| REQ-07 | AC-07: Crear y editar una receta | Parcial | `RecetasScreen.tsx:17-61` — lista de recetas con miniaturas; `RecetasScreen.tsx:63-133` — detalle con ingredientes y pasos; `store.ts:168,171,178` — `updateRecipe`, `addRecipePhoto`, `photosOf`; `e2e-servidor/fotos.spec.ts:13` — prueba de subida de foto en dos pasos. | No hay pantalla ni formulario para crear una receta nueva ni para editar nombre, raciones, minutos, ingredientes o pasos. Solo existe `updateRecipe` en el store sin UI de entrada. |
| REQ-09 | AC-09: Proponer platos, aceptar/descartar | Sin empezar | — | No existe ninguna pantalla de propuestas ni de moderación. No hay acción en `store.ts` para crear o revisar propuestas. Depende de CON-04 (propuestas de menú) y de la IA local (`Q-15`, `reviews/ia-local.md`). |
| REQ-11 | AC-11: Excluir persona de un evento | Sin empezar | — | No hay pantalla de gestión de eventos con lista de asistentes. No existe acción en `store.ts` para modificar la audiencia de un evento. |
| REQ-17 | AC-17: Cupo y renovación | Sin empezar | — | No existe chat, UI de cupo ni panel de renovación. Depende de definir el precio y el cupo (`Q-17`). |

### Siguientes bloques propuestos

1. **Compra prevista desde el menú (REQ-03).** Calcular la necesidad por raciones de las comidas, conservar los artículos manuales y marcar «revisar» cuando falten cantidad o unidad compatibles. Prueba de aceptación: AC-03 tal cual.
2. **Crear receta y editar campos (REQ-07).** Formulario en `RecetasScreen` para nombre, raciones, minutos, ingredientes y pasos. Prueba de aceptación: se crea una receta desde cero y se editan todos los campos; `npm test` pasa.
3. **Crear y mover comidas (REQ-02).** Sheet para añadir comida al menú y drag-and-drop (o botones) para mover entre días en `MenuScreen`. Prueba de aceptación: se crean tres comidas en días distintos y se mueve una; la vista se actualiza.
4. **Propuestas de menú (REQ-09).** Pantalla de propuestas con listar, aceptar y descartar platos. Bloqueado por CON-04 (formato de propuesta) y `Q-15` (IA local). Prueba de aceptación: se propone un plato, se acepta y aparece en el menú; se descarta otro y no aparece.
5. **Audiencia de eventos (REQ-11).** UI para añadir/quitar personas de un evento en `HoyScreen`/`MenuScreen`. Prueba de aceptación: se excluye una persona de un evento y no aparece en su vista; el cambio se sincroniza.
6. **Chat generativo con cupo (REQ-17).** Pantalla de chat con contador de mensajes y renovación. Bloqueado por `Q-17` (precio y cupo). Prueba de aceptación: tras alcanzar el cupo se muestra aviso; al renovar se reanuda.

### Actualización (12-11-2026, tarde)

| REQ | Estado | Evidencia |
|-----|--------|-----------|
| REQ-02 | Hecho | `MenuScreen.tsx` + `MealSheet.tsx`: huecos de comida y cena por día, añadir, mover (aviso si el hueco está ocupado) y quitar. E2E `e2e/menu.spec.ts`. |
| REQ-03 | Hecho | `core/shopping.ts` (necesidad por raciones, «revisar», fusión que respeta lo manual y lo comprado) y hoja «Compra prevista» en `CompraScreen.tsx`; aplicar es atómico (`repo.saveBatch`). E2E `e2e/compra.spec.ts`. |
| REQ-07 | Hecho | `RecipeEditorSheet.tsx`: crear y editar todos los campos. E2E `e2e/recetas.spec.ts`. El impacto sobre una compra revisada se ve en «Compra prevista». |
| REQ-11 | Sin empezar | El modelo del cliente guarda `audience` como lista de ids; el contrato (`audience.json`) usa un objeto con `household`, `roles`, `accounts`, `excluded` y `onlyMe`. Primero hay que alinear el modelo. |

### Actualización (12-11-2026, noche)

| REQ | Estado | Evidencia |
|-----|--------|-----------|
| REQ-09 | Hecho | Regla confirmada por el usuario: todos sugieren; administración y adultos aprueban. Contrato `meal-suggestion.json` y servidor S8 (`36d351f`). Lógica y store F14 (`09089c8`). Pantalla F15 (`b7e0c46`). E2E `e2e-servidor/sugerencias.spec.ts` (AC-09). IA bloqueada por Q-15. |
| REQ-11 | Hecho | `audience.json` corregido: `roles` son roles, no UUID. IndexedDB v3 con forma del contrato (`b5ac68d`). Hoja «Quién lo ve» (`2ddfbb9`). Eventos en vista Semana (`abe09e0`). E2E `e2e-servidor/agenda.spec.ts` (AC-11). |
| REQ-17 | Bloqueado | Q-17: pendiente fijar precio y cupo del chat. Sin ello no se avanza. |
