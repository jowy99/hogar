# Revisión de privacidad y acceso — TASK-002

| Campo | Valor |
| --- | --- |
| Tarea | TASK-002 |
| Revisión | 0.2 |
| Fecha | 12 nov 2026 |
| Alcance | Revisión documental con datos ficticios; nada probado en software real todavía. |
| Autor | Agente de seguridad |
| Fuentes | `CLAUDE.md`, `SPEC.md` v0.5, `CONTRACTS.md` (CON-01 a CON-05), `prompts/seguridad.md`, `ARCHITECTURE.md`, `project.json` |

---

## Principios

- **El servidor es autoridad.** Cada lectura y escritura pasa por el servidor que verifica rol, audiencia, cuenta, hogar y permisos efectivos (CON-01, `CLAUDE.md`).
- **`NOT_FOUND` frente a `FORBIDDEN`.** Una cuenta ajena o un elemento no visible devuelve `NOT_FOUND`. Un elemento visible con una acción denegada devuelve `FORBIDDEN` (CON-01).
- **Los cambios de permisos no amplían el caché.** Hasta que el servidor confirme, la copia local no se expande con nuevos datos (CON-01, `CLAUDE.md`).
- **Los mismos límites en respuesta, caché, fotos, avisos e IA.** La política de acceso se aplica en cada capa: respuesta del servicio, caché local, subida/visualización de fotos, notificaciones y contexto enviado a la IA (CON-01, `CLAUDE.md`).
- **Exclusión individual sobre incluye.** La exclusión explícita de una persona por audiencia tiene prioridad sobre la inclusión por rol o hogar (SPEC.md §Hogar, roles y visibilidad).
- **Menor = control de cuenta prevalece.** El rol de administrador de un hogar no concede privilegios de cuenta ni acceso automático a la agenda privada de otra persona. El control de cuenta prevalece en acciones restringidas (SPEC.md §Hogar, roles y visibilidad, § REQ-16).
- **Operaciones con `operationId` inmutable.** Repetir el mismo `operationId` con los mismos datos devuelve el recibo original. Cambiar los datos de la misma operación devuelve `INVALID_OPERATION_REUSE` (CON-02).
- **Contexto mínimo a la IA.** El chat y el planificador reciben solo los datos autorizados por semana y versión. Sin títulos privados, sin nombres de eventos restringidos ni restricciones alimentarias sin revisión (CON-04).

---

## Matriz de casos

| ID | Escenario | Actor | Acción | Resultado esperado del servicio | Caché local | Fotos | Avisos | Entrada a la IA | Cómo probarlo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **P-01a** | Dos administradores equivalentes; Bruno quita a Ana | Bruno (admin) | Eliminar a Ana del hogar | Permitido: queda Bruno como administrador (`ARCHITECTURE.md`: dos administradores equivalentes, preservar al menos uno). Pendiente decidir si requiere confirmación de Ana. | Al confirmarse, el dispositivo de Ana pierde los datos del hogar que ya no puede ver. | Sin impacto. | Aviso a Ana del cambio de rol. | Sin impacto. | Hogar con Ana y Bruno admin. Bruno elimina a Ana. Verificar `applied` y que Ana ya no lee el hogar. |
| **P-01b** | Último administrador intenta salir o degradarse | Bruno (único admin tras P-01a) | Abandonar el hogar o quitarse el rol | `FORBIDDEN`: no puede quedar el hogar sin administrador. | Sin cambios. | Sin impacto. | Mensaje que explica cómo nombrar antes a otro administrador. | Sin impacto. | Con un solo admin, intentar salir. Verificar `FORBIDDEN` y que el hogar mantiene administrador. |
| **P-02** | Exclusión individual: Leo excluido de evento compartido con «hogar» | Leo (miembro) | Leer evento excluido | `NOT_FOUND` en vista de tareas/agenda. | No se cachea. | Sin impacto. | No se genera aviso. | Sin impacto. | Crear evento con audiencia «hogar». Excluir a Leo explícitamente. Leo accede por ID y por lista. Verificar `NOT_FOUND`. |
| **P-03** | Evento «Solo yo» de Leo: visibilidad de Ana | Ana (admin) | Leer evento personal de Leo | Solo muestra bloque ocupado (intervalo). No muestra título ni descripción. | Caché solo el intervalo ocupado. | Sin impacto. | Si hay notificación del intervalo, no revela título. | Sin impacto. | Leo crea evento «Solo yo». Ana accede por agenda compartida. Verificar que solo se proyecta ocupado. |
| **P-04** | Evento «Solo yo» de Leo: planificador | Planificador (IA dispositivo) | Proponer horario | Recibe solo bloques de disponibilidad autorizados, sin título ni texto del evento. | Sin impacto. | Sin impacto. | Sin impacto. | Sin impacto. | Leo marca examen como «Solo yo». Ejecutar planificador. Verificar que no se usa título del evento. |
| **P-05** | Carla pide por ID un evento del Hogar Ana | Carla (adulto, otro hogar) | Obtener evento por ID | `NOT_FOUND` — cuenta ajena sin membresía. | Sin impacto. | Sin impacto. | Sin impacto. | Sin impacto. | Autenticar como Carla. Solicitar evento del Hogar Ana por ID. Verificar `NOT_FOUND`. |
| **P-06** | Nora ve el evento «Dentista de Nora» que la menciona pero no está en su audiencia | Nora (menor, 12 años) | Leer evento | `NOT_FOUND` — no está en la audiencia (solo Ana y Leo). | No se cachea. | Sin impacto. | No se genera aviso. | Sin impacto. | Crear evento «Dentista de Nora» con audiencia Ana y Leo. Nora accede por ID y lista. Verificar `NOT_FOUND`. |
| **P-07** | Nora intenta editar o borrar una tarea de Ana | Nora (menor) | Editar/eliminar tarea ajena | `FORBIDDEN` — sin capacidad de escritura. El rol de menor no concede privilegios de administrador ajeno. | Sin cambios. | Sin impacto. | Sin impacto. | Sin impacto. | Crear tarea de Ana. Nora intenta editarla y borrarla. Verificar `FORBIDDEN` en ambos casos. |
| **P-08** | Membresía de Leo revocada mientras está sin conexión | Leo (miembro, offline) | Reconectar con cola pendiente y copia local | Al reconectar: servidor revoca acceso. La copia local de datos ya no visibles se marca como inválida. Las operaciones pendientes sin permiso se descartan. Las operaciones pendientes con permiso se aplican. | Purga de datos del hogar. Cola pendiente se reevalúa. | Fotos subidas antes de la revocación se mantienen si ya estaban en cola de subida autorizada. Las referencias a recetas ya no accesibles se marcan como inválidas. | Los avisos de eventos ya no visibles se retiran. | Sin impacto. | Revocar membresía de Leo en servidor. Leo tiene operaciones pendientes. Reconectar. Verificar purga, descarte de operaciones no autorizadas y aplicación de las autorizadas. |
| **P-09** | Cierre de sesión en dispositivo compartido | Cualquier actor | Cerrar sesión | Purga completa del almacenamiento por cuenta. Operaciones pendientes se envían o se descartan según permiso vigente. | Purga total de la cuenta. | Las fotos subidas se mantienen. Las referencias locales se borran. | Los avisos de la cuenta se borran. | Sin impacto. | Cerrar sesión en app. Verificar que no queda ningún dato de la cuenta en almacenamiento local. |
| **P-10** | Foto de una receta: quién puede verla y descargarla | Ana (sube foto) | Subir foto a receta; otros la visualizan | Solo miembros del hogar con acceso a la receta pueden ver y descargar. Metadatos de ubicación eliminados antes del almacenamiento. | Caché de foto solo para usuarios autorizados. | Metadatos de ubicación eliminados. Estado pasa a disponible tras validación. Reintentable con mismo ID. | Sin impacto. | Sin impacto. | Ana sube foto con EXIF. Verificar que EXIF se borra. Otros miembros acceden; Carla (otro hogar) no. |
| **P-11** | Restricción alimentaria de Nora: quién la ve | Nora (menor, restricción sensible) | Consultar restricción | **Decidido · Q-09 (12-11-2026).** Nora y un administrador del hogar pueden registrarla; la app (menú, compra, IA local) y quienes cocinan para ella pueden leerla. | Caché local respeta mismo filtro. | Sin impacto. | Sin impacto. | La IA es local (Q-15): recibe etiquetas mínimas. Sin nombres ni datos personales. | Nora registra su restricción; Ana (admin) la edita; Carla no la ve; el planificador la aplica. |
| **P-12** | Petición de menú al chat: contexto mínimo | Ana | Pedir menú por chat | Se envía solo semana, zona, bloques de disponibilidad, tareas con duración y plazo, persona fija o candidatos. Sin nombres de eventos privados, sin restricciones alimentarias sin revisión, sin títulos. | Sin impacto. | Sin impacto. | Sin impacto. | Contexto mínimo: disponibilidad, tareas, raciones. Sin títulos, sin nombres de menores, sin restricciones sin revisar. | Pedir menú al chat. Verificar payload enviado: sin datos privados. |
| **P-13** | Aviso de evento con audiencia restringida | Servicio de avisos (servidor) | Generar notificación de evento | El aviso muestra solo intervalo y tipo de actividad a quien no está en audiencia. No revela título ni descripción. | Caché del aviso respeta audiencia. | Sin impacto. | Aviso parcial para no autorizados. Aviso completo para autorizados. | Sin impacto. | Crear evento restringido. Verificar aviso para Leo (excluido) vs Ana (autorizada). |
| **P-14** | Operación repetida con mismo `operationId` y datos idénticos | Cualquier actor autorizado | Reenviar operación con mismo `operationId` | Devuelve el recibo original (`applied` con misma versión). Idempotencia. | Sin impacto. | Sin impacto. | Sin impacto. | Sin impacto. | Crear operación, reenviar mismo `operationId`. Verificar recibo idéntico. |
| **P-15** | Operación repetida con mismo `operationId` pero datos cambiados | Cualquier actor | Reenviar operación con mismo `operationId` y payload distinto | `INVALID_OPERATION_REUSE`. Rechazo con código. | Sin cambios. | Sin impacto. | Sin impacto. | Sin impacto. | Crear operación, modificar payload, reenviar mismo `operationId`. Verificar `INVALID_OPERATION_REUSE`. |

---

## Riesgos abiertos

| Riesgo | Impacto | Mitigación propuesta | Decisión pendiente |
| --- | --- | --- | --- |
| Caducidad de la copia local offline | Un dispositivo desconectado podría conservar datos después de revocación de acceso. | Evaluar permisos en cada operación antes de aplicar. Purgar al reconectar. | **Pendiente: Q-16** — cuánto tiempo puede leer datos descargados un dispositivo desconectado antes de exigir verificación. |
| Restricciones alimentarias de menores en IA | Datos sensibles de menores podrían llegar a un proveedor externo sin consentimiento adecuado. | Enviar solo etiquetas mínimas tras revisión. Separar nombre de dato. | **Pendiente: Q-09** — quién administra restricciones, consentimiento explícito y si pueden enviarse a la IA. |
| Exclusión individual no propagada a todas las capas | La exclusión podría aplicarse en respuesta del servicio pero no en caché, fotos o avisos. | Aplicar la misma política de audiencia en cada capa de forma explícita. | Confirmado en principios. Queda por implementar y probar en cada módulo. |
| Revocación en offline con cola pendiente | Operaciones pendientes podrían ejecutarse después de la revocación si no se reevalúan. | Reevaluar permisos antes de aplicar cada operación al reconectar. Descartar las no autorizadas. | Confirmado en CON-02. Queda por probar el caso P-08. |
| Metadatos de ubicación en fotos | Las fotos subidas podrían conservar EXIF con ubicación del dispositivo. | Eliminar EXIF antes del almacenamiento. Validar en subida. | Confirmado en CONTRATO. Queda por implementar el filtro de metadatos. |
| Creación de hogar por menores | No está claro si un menor puede crear su propio hogar ni qué flujo de autorización aplica. | Separar edad y tutoría del rol. Mantener como alcance de producto pero pendiente de diseño. | **Pendiente: Q-08** — autorización de menores, creación de hogar propio. |
| Hogares adicionales de pago | El cobro mensual para hogares adicionales y su aislamiento de datos no está definido. | Diseñar aislamiento de datos por hogar desde el inicio. | **Pendiente: Q-15** — gasto máximo de IA, alojamiento y tratamiento de datos. |

---

## Requisitos para altas reales

### 1. Controles mínimos antes de la primera alta real

1. **Identidad separada del modelo de roles.** La cuenta tiene su propia identidad y la membresía es única por cuenta y hogar (`ARCHITECTURE.md`, tabla «Cuenta, relación de tutela, hogar, membresía, rol y permisos»).
2. **Autorización en cada lectura y escritura del servidor.** La API autoriza cada lectura y escritura; una sola servicio al principio (`ARCHITECTURE.md`, «Servicio y datos compartidos»).
3. **Purga local al cerrar sesión o revocar.** Separar almacenamiento por cuenta, purgar datos tras cierre de sesión o revocación detectada (`ARCHITECTURE.md`, «Límite de confianza»).
4. **Caducidad de la copia local.** `Q-16` — pendiente acordar cuánto tiempo puede seguir leyendo datos descargados un dispositivo desconectado antes de exigir verificación. Probar caducidad, cierre de sesión, perfiles limitados y revocación.
5. **Registro sin títulos privados, texto del chat ni restricciones.** No registrar texto del chat, títulos privados ni restricciones en trazas (`ARCHITECTURE.md`, «Límite de confianza»).
6. **Fotos sin metadatos de ubicación.** Eliminar metadatos de ubicación al preparar imágenes (`ARCHITECTURE.md`, «Fotos»).
7. **Borrado de cuenta.** Preparar entorno de publicación después de probar borrado de cuenta.
8. **Recuperación de acceso con responsable definido.** Definir quién puede recuperar acceso y quién recibe avisos de fallos de sincronización.

### 2. Menores en España

| Pregunta | Por qué importa | Quién decide | Estado |
| --- | --- | --- | --- |
| Edad de consentimiento y autorización de quien ejerce la tutela | En España, si se basa en consentimiento el tratamiento de datos de una persona menor de 14 años, el artículo 7 de la LOPDGDD requiere el de quienes ejerzan patria potestad o tutela. Esa regla se refiere al tratamiento de datos. | Producto + asesoría legal | Pendiente · Q-08 |
| Qué datos mínimos pide el alta de un menor | Crear un hogar, compartir datos o contratar una mensualidad son decisiones separadas del tratamiento. | Producto | Pendiente · Q-08 |
| Cómo se verifica y revoca la autorización | Antes de incorporar a menores reales, revisar el alta, qué datos hacen falta, cómo se verifica una autorización cuando proceda, qué capacidades concede y cómo se revoca. | Producto + backend | Pendiente · Q-08 |
| Si un menor puede crear su propio hogar | No está definido si un menor puede crear su propio hogar ni qué flujo de autorización aplica. | Producto | Pendiente · Q-08 |
| Facturación solo por adulto | Propuesta de producto: facturación gestionada por una persona adulta. El cobro efectivo se habilita después de fijar precio, condiciones de cancelación, titular de facturación y proveedor. | Producto + finanzas | Pendiente · Q-08 |

*Nota: LOPDGDD art. 7 y RGPD arts. 8 y 9 citados en [RELEASE.md](RELEASE.md) §Acceso de menores en España. El resto a validar con asesoría legal.*

### 3. Restricciones alimentarias (`Q-09`)

- **Quién las consulta y administra (decidido · `Q-09`, 12-11-2026):** la propia persona y los administradores del hogar las registran; las funciones de la app que las necesitan y quienes cocinan pueden leerlas. Ver `ARCHITECTURE.md`, «Decisiones del usuario».
- **Consentimiento explícito:** Las restricciones alimentarias de menores incluyen datos de salud (alergias, diabetes) que constituyen categoría especial de datos según RGPD art. 9. Propuesta: pedir consentimiento explícito de quien ejerce la tutela antes de guardar el detalle. La base legal y la forma del consentimiento están por validar con asesoría.
- **Envío a la IA:** Propuesta para validar — solo etiquetas mínimas tras revisión, sin nombres ni datos personales. Los datos de restricciones deben revisarse antes de usar un proveedor real (`ARCHITECTURE.md`, «Planificación»). El chat y el planificador reciben solo los datos autorizados por semana y versión (`CONTRACTS.md`, CON-04).

*Datos de salud (restricciones alimentarias, diabetes, alergias) = categoría especial (RGPD art. 9). El resto a validar con asesoría.*

### 4. Proveedor de IA (`Q-15`, `DEC-06`)

Lista de comprobación antes de activar un proveedor real:

| Comprobación | Detalle |
| --- | --- |
| Ubicación del tratamiento | Definir dónde se procesan los datos enviados al proveedor. |
| Retención y uso para entrenamiento | Verificar políticas de retención y si los datos se usan para entrenar modelos. |
| Contrato de encargado | Acordar tratamiento de datos y proveedores para el mercado inicial (`Q-15`). |
| Contexto mínimo | El proveedor recibe el contexto mínimo autorizado (`ARCHITECTURE.md`, «Planificación»). Nombres, títulos de eventos y diagnósticos quedan fuera del contexto propuesto. |
| Límite de coste | Acordar gasto máximo de IA y alojamiento (`Q-15`). La propuesta de menú pasa por un adaptador con límite de coste y tiempo máximo. |
| Formato validado | Formato validado en el adaptador de servidor. |

**Mientras tanto:** usar un proveedor simulado (adaptador ficticio en pruebas, `DEC-06`).

*DEC-06: elegir identidad, IA y tratamiento tras validar edad, datos permitidos y presupuesto para España. Pendiente de decisión Q-08 y Q-15.*

### 5. Pruebas que deben existir antes del alta real

| Casos | Qué verifican | Implementa | Verifica |
| --- | --- | --- | --- |
| P-01a, P-01b, P-05, P-07, P-14, P-15 | Administradores, cuenta ajena, acción denegada e idempotencia de operaciones | `TASK-004` | `TASK-009` |
| P-02, P-03, P-04, P-06, P-13 | Audiencia, exclusión, «Solo yo», planificador y avisos | `TASK-006` | `TASK-009` |
| P-08, P-09 | Revocación sin conexión, purga local y cierre de sesión | `TASK-004` (servidor), `TASK-012` (cliente) | `TASK-009` |
| P-10 | Fotos: acceso por receta y sin metadatos de ubicación | `TASK-004` | `TASK-009` |
| P-11, P-12 | Restricciones alimentarias y contexto mínimo enviado a la IA | `TASK-008`, con la política de `TASK-011` | `TASK-009` |

*Estas pruebas deben pasar en servidor real antes de la primera alta con datos reales.*

### 6. Entrega

- **Tarea:** TASK-002
- **Revisión:** 0.2
- **Archivos revisados:** `RELEASE.md` (§Acceso de menores en España), `ARCHITECTURE.md` (DEC-06, Q-08, Q-09, Q-15, Q-16, «Límite de confianza»)
- **Escenarios probados:** Ninguno en software real.
- **Resultados:** Revisión documental. Se ha sustituido «Pendiente: parte B» por controles mínimos, tabla de menores, restricciones alimentarias, checklist de proveedor IA, pruebas requeridas y entrega.
- **Riesgos pendientes:** Edad de consentimiento y autorización de tutela (Q-08); creación de hogar por menores (Q-08); administración de restricciones alimentarias (Q-09); proveedor de IA y gasto máximo (Q-15); caducidad de copia local offline (Q-16).
- **Siguiente responsable:** backend en `TASK-003`, que fija stack y contratos teniendo en cuenta esta matriz; la implementación llega en `TASK-004`, `TASK-006` y `TASK-008`, y la verificación en `TASK-009`. Antes de altas reales el usuario debe resolver `Q-08`, `Q-09`, `Q-15` y `Q-16`.
