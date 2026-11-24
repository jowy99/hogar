# Contratos compartidos · revisión propuesta 0.1

`TASK-003` convierte estos contratos en esquemas, fixtures y reglas verificables. Backend custodia los contratos. Frontend y seguridad revisan la propuesta. Una revisión se congela antes del trabajo paralelo.

## CON-01 · Acceso y proyección de datos

Una membresía aporta `householdId`, `accountId`, `roleId` y permisos efectivos por sección. La política de la cuenta filtra acciones restringidas por edad o autorización. La audiencia de un objeto puede incluir hogar, roles y cuentas concretas, con exclusiones explícitas por persona. El objeto personal puede permanecer en «Solo yo». Para contenido del hogar, acceder exige membresía vigente, capacidad efectiva y audiencia. Para editar o aprobar, se exige además la capacidad de escritura correspondiente. La proyección de ocupado comparte solo intervalo. Cuenta ajena o elemento no visible devuelve `NOT_FOUND`. Un objeto visible con una acción denegada devuelve `FORBIDDEN`. Los cambios de permisos no amplían el caché hasta confirmarse.

## CON-02 · Operaciones y sincronización

La petición incluye `deviceId` y una lista ordenada de operaciones. Cada operación contiene `operationId` UUID, `scopeId` UUID, `entityId` UUID, `entityType` enum, `action` enum, `baseVersion` entero o nulo para creación, `dependsOn` lista de UUID y `payload` validado por acción. La identidad de la cuenta sale de la sesión. La versión del objeto aumenta al aplicar una edición. Las respuestas por operación son `applied` con versión, `conflict` con datos visibles para decidir, `rejected` con código, o `waiting_dependency`. Repetir un identificador para la misma operación devuelve el recibo original. Un cambio en los datos de la misma operación devuelve `INVALID_OPERATION_REUSE`. Una nueva operación puede resolver un conflicto indicando la versión vigente.

Validación del `payload` en `create` y `update` (S-03, 18-11-2026): cada tipo tiene su esquema en `contracts/schemas/` (`task.json`, `calendar-event.json`, `recipe.json`, `shopping-item.json`, `meal-entity.json`, además de los que ya existían para perfiles, sugerencias, rutinas y relevos). El payload es la entidad completa sin `id` ni `version`; una propiedad de más, un campo obligatorio ausente o un tipo incorrecto devuelven `rejected` `VALIDATION_FAILED`. Reglas adicionales: `task.assigneeId` debe ser miembro del hogar (`VALIDATION_FAILED`); un evento se crea con `ownerId` igual a la cuenta de la sesión (`FORBIDDEN`) y su `ownerId` no cambia (`VALIDATION_FAILED`); un menor puede editar su tarea pero no cambiar `assigneeId` (`FORBIDDEN`). Los permisos se comprueban antes que la forma en `update`, así que una entidad invisible sigue respondiendo `NOT_FOUND`.

La lectura incremental recibe cursor opaco por cuenta y dispositivo. Devuelve cambios filtrados, retiradas por revocación y cursor siguiente. Un cursor expirado pide reemplazar la copia autorizada; el cursor también caduca si cambió el rol de la cuenta o es de otro hogar (S-05), preservando las operaciones aún pendientes que sigan permitidas. La sincronización se reintenta con red disponible y retroceso entre fallos transitorios. Los permisos se evalúan de nuevo antes de cada operación. Un artículo borrado no vuelve a crearse por recibir `markPurchased`. Si dos operaciones dejan el mismo estado de compra, el resultado es idempotente.

Límites de uso por cuenta (S-08): 120 envíos y 240 lecturas de sincronización por minuto, y 120 reservas de foto por hora; al superarlos, `429` `RATE_LIMITED` con `retry-after`, y la app reintenta más tarde. Cupo de fotos: 20 por receta y 1 GB por hogar (contando las reservas a medio subir y sin contar las de recetas borradas); al superarlo, `413` `QUOTA_EXCEEDED`.

Las fotos tienen `attachmentId` UUID, estado local, tipo y tamaño. La reserva de subida se autoriza sobre la receta. El envío es reintentable con el mismo identificador. El estado pasa a disponible después de validar la subida. Las referencias a fotos pendientes conservan la relación con la receta durante un reinicio.

## CON-03 · Ocurrencias y planificación

Entrada al planificador: semana y zona, bloques de disponibilidad con inicio y fin, tareas con duración entera en minutos, plazo y ventana, persona fija o candidatos, reglas por rutina y versión de los elementos. No necesita título de un evento privado. Salida: propuestas con `occurrenceId`, persona, intervalo, razón y revisión usada. Incluye tareas sin asignar y motivo. Aplicar o proponer cambios produce operaciones de CON-02. Un relevo usa dos aceptaciones autenticadas y revisiones de las ocurrencias. Revisa asignación y solapamientos antes de confirmar.

Ejemplo válido. Una limpieza flexible de 45 minutos con plazo el domingo se propone el sábado por la mañana al respetar la disponibilidad. Ejemplo rechazado. La propuesta intenta mover un turno fijo o aplicar un relevo con una sola aceptación.

## CON-04 · Menú, recetas y propuestas

Una comida lleva `mealId`, `date` como fecha local, `slot` enum configurable, `recipeRevisionId` o nota, `plannedServings` entero positivo y asistentes autorizados. La generación recibe únicamente los datos permitidos de esa semana y versión, días fijados, raciones, exclusiones y preferencias. Devuelve cambios de borrador, ingredientes declarados, advertencias por información incompleta y razón. El validador revisa datos, duplicados, restricciones, días fijados y permisos antes de admitir cambios. Una respuesta del modelo nunca publica directamente.

Al aplicar una propuesta, comprobar versiones de comidas, permisos y restricciones vigentes. Las discrepancias devuelven `NEEDS_REVIEW` con el cambio autorizado. Cuando cambian ingredientes o comensales, el cliente muestra el impacto previsto sobre la compra y conserva artículos añadidos manualmente. Las unidades incompatibles se muestran por separado. Una revisión de receta que ya se usó queda disponible como referencia histórica.

Ejemplo válido. Cambiar solo el jueves y confirmar el borrador preserva el martes fijado. Ejemplo rechazado. Una sustitución contiene un ingrediente excluido para un comensal, desconoce un componente que requiere revisión o usa una versión anterior del jueves que se editó en otro dispositivo.

## CON-05 · Cupo de IA y derecho a hogares

El servicio devuelve `remaining`, `resetAt` y estado por hogar. Reserva un uso con cada petición nueva, lo contabiliza al completar la respuesta y lo libera tras un fallo. Reintentar con el mismo identificador recupera la operación. Si el cupo se agota devuelve `AI_QUOTA_EXHAUSTED` y próxima renovación. La limpieza local queda disponible.

Titular del plan y membresía del hogar son relaciones distintas. El servicio consulta un derecho simulado en la beta al crear un hogar adicional. Una invitación a un hogar ajeno no consume plazas de creación.

## CON-06 · Acceso y sesiones (aprobado el 18-11-2026, DEC-06 opción A)

Acceso propio en el servidor. La app y el servidor se publican en el mismo dominio; la sesión viaja en una cookie `sid` (`HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, 30 días, se renueva con el uso). Toda petición que cambia estado con cookie exige un `Origin` de la lista permitida. Errores con el formato común `{ code }`; los textos los decide la app.

| Método y ruta | Entrada | Respuesta correcta | Errores (`code`) |
| --- | --- | --- | --- |
| `POST /auth/register` | `{ name, email, password }` | `202` `{ verification: 'sent' }` siempre, sin sesión ni cuenta: envía un código de verificación (o, si el correo ya tiene cuenta, un aviso al titular) | `VALIDATION_FAILED` (con `field`), `RATE_LIMITED` |
| `POST /auth/login` | `{ email, password }` | `200` `{ account }` + cookie | `INVALID_CREDENTIALS` (siempre el mismo, exista o no la cuenta), `RATE_LIMITED` |
| `POST /auth/code/request` | `{ email }` | `202` siempre (no revela si la cuenta existe); código de entrada | `VALIDATION_FAILED`, `RATE_LIMITED` |
| `POST /auth/code/verify` | `{ email, code, purpose: 'login' \| 'verify' }` | `200` `{ account }` + cookie. Con `verify` se crea la cuenta (verificada) con el nombre y la contraseña del registro ligados a ese código | `INVALID_CODE` (incorrecto, caducado o agotado: el mismo), `RATE_LIMITED` |
| `POST /auth/oauth/nonce` | — | `200` `{ nonce }` + cookie `oidc_nonce` (HttpOnly, 10 min, `Path=/auth/oauth`) | `RATE_LIMITED` |
| `POST /auth/oauth/google` | `{ idToken }`; el token debe traer el `nonce` emitido (o su SHA-256 en hex) y la petición, la cookie `oidc_nonce`, que se borra al usarla (F-0005) | `200` `{ account, created }` + cookie | `INVALID_TOKEN`, `PROVIDER_DISABLED` (sin `GOOGLE_CLIENT_ID`) |
| `POST /auth/oauth/apple` | `{ idToken, name? }` | igual | `INVALID_TOKEN`, `PROVIDER_DISABLED` (sin `APPLE_CLIENT_ID`) |
| `POST /auth/password/forgot` | `{ email }` | `202` siempre | `VALIDATION_FAILED`, `RATE_LIMITED` |
| `POST /auth/password/reset` | `{ token, password }` | `200` `{ account }` + cookie; cierra las demás sesiones | `INVALID_TOKEN`, `VALIDATION_FAILED` |
| `POST /auth/logout` | — | `204`, borra la cookie y revoca la sesión | — |
| `GET /auth/session` | — | `200` `{ account }` | `UNAUTHENTICATED` |

`account` = `{ id, name, email, emailVerified }`.

Reglas:
- Contraseña: 10 a 128 caracteres, sin lista de comunes ni nombre o correo (mismas reglas que `prototype/src/core/authValidation.ts`). Se guarda con `scrypt` (sal aleatoria por cuenta) y se compara en tiempo constante; si la cuenta no existe se compara igualmente contra un valor ficticio.
- Código: 6 cifras con `crypto.randomInt`, guardado como HMAC con un secreto del servidor, caduca a los 10 minutos, un solo uso, 5 intentos; pedir uno nuevo invalida el anterior.
- Límites: 5 intentos de entrada por correo e IP cada 15 minutos y 20 por IP; 5 comprobaciones de código por correo cada 15 minutos; 3 códigos o enlaces por correo cada 10 minutos. Los intentos de un código se gastan en la misma sentencia que lo lee. Detrás de un proxy, `TRUST_PROXY` = número de saltos de confianza.
- Sesión: token aleatorio de 32 bytes; en la base solo se guarda su hash. Caduca a los 30 días sin uso y, como máximo, a los 90 de abrirse. Cerrar sesión la revoca; cambiar la contraseña revoca las demás. Las respuestas de `/auth/*` llevan `Cache-Control: no-store`.
- Google y Apple: se verifica el `id_token` (firma con sus claves públicas, `iss`, `aud`, caducidad y `email_verified`). Si el correo coincide con una cuenta verificada, se vincula. Si coincide con una cuenta sin verificar, se verifica, se borra su contraseña y se cierran sus sesiones (defensa contra el secuestro previo de cuentas).
- Registro con contraseña: no existe cuenta hasta confirmar el código (R-0001 F-0001/F-0003). Solo vale el último código pedido, así que una contraseña registrada por un tercero nunca llega a activarse. Una cuenta antigua sin verificar que entra con código o con Google pierde la contraseña y las sesiones previas. Restablecer: solo vale el último enlace; una contraseña que no cumple no lo gasta.
- La identidad de prueba `x-test-account` solo vale con `ALLOW_TEST_IDENTITY=1` (pruebas y desarrollo).
- El resto de rutas toman la cuenta de la cookie `sid` (`HttpOnly`, `Secure`, `SameSite=Lax`, 30 días renovados con el uso). Las peticiones que cambian datos con un `Origin` desconocido reciben `403` `FORBIDDEN_ORIGIN`. CORS responde con `access-control-allow-credentials: true` a los orígenes admitidos; el cliente usa `credentials: 'include'`. La API y la PWA deben compartir sitio (mismo dominio o subdominio) para que la cookie viaje.

## CON-07 · Hogar, invitaciones y miembros (18-11-2026, REQ-06; servidor implementado)

Todas las rutas exigen sesión (CON-06). `role` ∈ `admin` | `adult`. Las invitaciones de menores quedan fuera hasta resolver REQ-16 (flujo de edad y autorización).

| Ruta | Quién | Cuerpo | Respuesta | Errores |
|---|---|---|---|---|
| `POST /households` | cualquier cuenta | `{ name }` (1-60) | `201` `{ household: { id, name }, role: 'admin' }` | `VALIDATION_FAILED`, `HOUSEHOLD_LIMIT` |
| `GET /households/:id/members` | miembro | — | `200` `{ members: [{ accountId, name, role }] }` | `NOT_FOUND` |
| `PATCH /households/:id` | admin | `{ name }` | `200` `{ household }` | `NOT_FOUND`, `FORBIDDEN`, `VALIDATION_FAILED` |
| `POST /households/:id/invitations` | admin con correo verificado | `{ role }` | `201` `{ invitation: { id, role, expiresAt }, token }` | `NOT_FOUND`, `FORBIDDEN`, `EMAIL_NOT_VERIFIED`, `VALIDATION_FAILED` |
| `GET /households/:id/invitations` | admin | — | `200` `{ invitations: [{ id, role, expiresAt, createdBy }] }` (solo vigentes) | `NOT_FOUND`, `FORBIDDEN` |
| `DELETE /households/:id/invitations/:invId` | admin | — | `204` | `NOT_FOUND`, `FORBIDDEN` |
| `POST /invitations/preview` | cuenta | `{ token }` | `200` `{ householdName, invitedBy, role }` | `INVALID_INVITATION` |
| `POST /invitations/accept` | cuenta con correo verificado | `{ token }` | `200` `{ household: { id, name }, role }` | `INVALID_INVITATION`, `EMAIL_NOT_VERIFIED`, `ALREADY_MEMBER` |
| `PATCH /households/:id/members/:accountId` | admin | `{ role }` | `200` `{ member }` | `NOT_FOUND`, `FORBIDDEN`, `LAST_ADMIN`, `VALIDATION_FAILED` |
| `DELETE /households/:id/members/:accountId` | admin, o la propia cuenta (salir) | — | `204` | `NOT_FOUND`, `FORBIDDEN`, `LAST_ADMIN` |

Reglas:
- Crear un hogar hace admin a quien lo crea. Límite de hogares creados por cuenta: derecho simulado en la beta (CON-05), `HOUSEHOLDS_PER_ACCOUNT`, 3 por defecto; aceptar una invitación no cuenta.
- Invitación: enlace `APP_URL/#invitacion=<token>`, token aleatorio de 32 bytes guardado como hash, caduca a los 7 días, un solo uso (consumo atómico). Vale para una persona; no está ligada a un correo concreto.
- Un hogar nunca se queda sin admin: degradar o quitar al último devuelve `LAST_ADMIN`.
- Quien no es miembro recibe `NOT_FOUND` (no se revela que el hogar existe); un miembro sin permiso recibe `FORBIDDEN` (CON-01).
- Quitar a un miembro o que salga corta su acceso en la siguiente petición; sus datos personales «Solo yo» de ese hogar se borran (CON-01, revocación).
- Límite: 20 invitaciones creadas por hogar y día; 10 intentos de `preview`/`accept` por cuenta cada 15 minutos (`RATE_LIMITED`).
- Cambio respecto a la ruta anterior de revocación: quitar al último admin devolvía `403 FORBIDDEN`; ahora es `409 LAST_ADMIN` (ningún cliente la usaba).

## CON-08 · Personas: @usuario, códigos, solicitudes y avisos (23-11-2026; servidor y cliente implementados)

Todas las rutas exigen sesión. Parentesco ∈ `partner` `parent` `child` `grandparent` `relative` `flatmate` `other`.

| Ruta | Quién | Cuerpo | Respuesta | Errores |
|---|---|---|---|---|
| `GET /me` | cuenta | — | `{ account: { id, displayName, username, ageBand, isMinor, preferences }, memberships }` | — |
| `POST /me/complete` | cuenta | `{ username, ageBand: 'adult' \| 'teen' }` | `200` | `USERNAME_TAKEN`, `ALREADY_COMPLETE`, `VALIDATION_FAILED` |
| `GET /me/username-available?u=` | cuenta | — | `{ valid, available }` (30 por minuto) | `RATE_LIMITED` |
| `PATCH /me/username` | cuenta | `{ username }` | `200` | `USERNAME_TAKEN`, `USERNAME_COOLDOWN` |
| `PATCH /me/preferences` | cuenta | `{ theme?, mode?, askHousehold? }` | `{ preferences }` | `VALIDATION_FAILED` |
| `POST /households/:id/codes` | admin verificado | — | `201` `{ code: { id, value, expiresAt } }` | `FORBIDDEN`, `NOT_FOUND`, `RATE_LIMITED` |
| `POST /join-requests` | cuenta completa y verificada | `{ code, kinship, role: 'adult' \| 'minor' }` | `202` `{ request: { id, status } }` | `INVALID_CODE`, `ALREADY_MEMBER`, `ALREADY_REQUESTED`, `PROFILE_INCOMPLETE`, `RATE_LIMITED` |
| `GET /me/join-requests`, `DELETE /me/join-requests/:id` | cuenta | — | propias | `NOT_FOUND` |
| `GET /households/:id/join-requests` | admin | — | `{ requests }` pendientes | `FORBIDDEN`, `NOT_FOUND` |
| `POST /households/:id/join-requests/:rid/accept` \| `/reject` | admin | `{ role }` al aceptar | `204` | `MINOR_ROLE`, `NOT_FOUND` |
| `GET /me/notifications`, `POST /me/notifications/read` | cuenta | — | avisos propios | — |
| `GET /push/key`, `POST` y `DELETE /me/push` | cuenta | `{ endpoint }` | `204` | `PUSH_DISABLED`, `VALIDATION_FAILED` |

Reglas:
- **Enlace** (CON-07): entra directo con el rol que fijó el admin, guarda el parentesco y avisa a los admins. **Código:** 12 caracteres de un alfabeto de 30 (≈ 2^59), 48 horas, un uso; crea una solicitud de 14 días. Hasta aceptarla no se ve ni el nombre del hogar.
- Código mal escrito, inexistente, caducado, anulado o usado: la misma respuesta. Máximo 10 intentos por cuenta y 30 por IP cada 15 minutos. Los límites viven en memoria.
- Nadie entra como admin por código. Quien declara 14-17 años solo puede ser `minor` y no crea hogares; los menores de 14 no crean cuenta. **La edad es declarada: falta la revisión legal (REQ-16).**
- Sin @usuario y edad no se crea ni se entra en un hogar. @usuario: `^[a-z][a-z0-9_]{2,19}$`, único, cambio cada 30 días, el anterior reservado 90.
- Push sin contenido y solo a servicios conocidos (Google, Mozilla, Apple, Windows), para que el servidor no pueda usarse contra otras direcciones.
- Un menor solo marca sus tareas y turnos como hechos (cambia CON-02).
- `recipe.color`, `task.routineRef`, `shoppingItem.position` y `aisle`, y en `routine`: `endDate`, `month`, `weekday`, `time`, `times` y `exceptions`.

## CON-09 · Calendario en Google y Apple (24-11-2026; en implementación)

Cada persona puede crear, por hogar, un enlace privado `.ics` para suscribirse desde Google Calendar, Apple Calendario o ambos. Solo lectura: la app sigue siendo el origen. El enlace contiene los eventos que esa persona puede ver (`canSee` en el momento de la petición), incluidos sus «Solo yo»; nunca los de otras personas que la excluyen.

| Ruta | Quién | Respuesta |
| --- | --- | --- |
| `GET /households/:id/calendar-feed` | Miembro | `200 { active, createdAt }` |
| `POST /households/:id/calendar-feed` | Miembro | `201 { path }` con `/calendar/<token>.ics`. Crea o sustituye: el anterior deja de valer. Es la única vez que se ve |
| `DELETE /households/:id/calendar-feed` | Miembro | `204` |
| `GET /calendar/<token>.ics` | Quien tiene el enlace | `200 text/calendar`; `404` si no existe, se revocó o la persona ya no está en el hogar; `429` |

Invariantes: el token (256 bits) se guarda con hash; la ruta no se registra en los logs; sin caché; quien no es miembro recibe `404`. Horas en `Europe/Madrid`. Eventos desde hace 90 días, 2000 como máximo. Lo que Google o Apple ya descargaron no se puede retirar: la interfaz lo avisa.

Fase siguiente, pendiente de credenciales del usuario: Google con permiso limitado a un calendario propio (`calendar.app.created`), porque la suscripción de Google puede tardar alrededor de un día según usuarios.
