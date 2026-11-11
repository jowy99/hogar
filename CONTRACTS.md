# Contratos compartidos · revisión propuesta 0.1

`TASK-003` convierte estos contratos en esquemas, fixtures y reglas verificables. Backend custodia los contratos. Frontend y seguridad revisan la propuesta. Una revisión se congela antes del trabajo paralelo.

## CON-01 · Acceso y proyección de datos

Una membresía aporta `householdId`, `accountId`, `roleId` y permisos efectivos por sección. La política de la cuenta filtra acciones restringidas por edad o autorización. La audiencia de un objeto puede incluir hogar, roles y cuentas concretas, con exclusiones explícitas por persona. El objeto personal puede permanecer en «Solo yo». Para contenido del hogar, acceder exige membresía vigente, capacidad efectiva y audiencia. Para editar o aprobar, se exige además la capacidad de escritura correspondiente. La proyección de ocupado comparte solo intervalo. Cuenta ajena o elemento no visible devuelve `NOT_FOUND`. Un objeto visible con una acción denegada devuelve `FORBIDDEN`. Los cambios de permisos no amplían el caché hasta confirmarse.

## CON-02 · Operaciones y sincronización

La petición incluye `deviceId` y una lista ordenada de operaciones. Cada operación contiene `operationId` UUID, `scopeId` UUID, `entityId` UUID, `entityType` enum, `action` enum, `baseVersion` entero o nulo para creación, `dependsOn` lista de UUID y `payload` validado por acción. La identidad de la cuenta sale de la sesión. La versión del objeto aumenta al aplicar una edición. Las respuestas por operación son `applied` con versión, `conflict` con datos visibles para decidir, `rejected` con código, o `waiting_dependency`. Repetir un identificador para la misma operación devuelve el recibo original. Un cambio en los datos de la misma operación devuelve `INVALID_OPERATION_REUSE`. Una nueva operación puede resolver un conflicto indicando la versión vigente.

La lectura incremental recibe cursor opaco por cuenta y dispositivo. Devuelve cambios filtrados, retiradas por revocación y cursor siguiente. Un cursor expirado pide reemplazar la copia autorizada, preservando las operaciones aún pendientes que sigan permitidas. La sincronización se reintenta con red disponible y retroceso entre fallos transitorios. Los permisos se evalúan de nuevo antes de cada operación. Un artículo borrado no vuelve a crearse por recibir `markPurchased`. Si dos operaciones dejan el mismo estado de compra, el resultado es idempotente.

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
