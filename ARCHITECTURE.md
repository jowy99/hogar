# Arquitectura propuesta · v0.5

## Componentes y datos

- **Cliente multiplataforma.** Probar primero una PWA por enlace HTTPS. Usar manifiesto y service worker para la interfaz sin red e IndexedDB para datos, fotos acotadas y cola. Guardar el cambio local y su operación juntos. Probar actualización y recuperación en iPhone real. Mantener reglas de dominio y API independientes del cliente. Flutter con SQLite o un empaquetado de la interfaz web se evaluarán para la fase nativa.
- **Servicio y datos compartidos.** Propuesta de una API modular y una base relacional PostgreSQL, con autenticación separada del modelo de roles. Un solo servicio al principio. Los módulos son cuentas y hogares, agenda y rutinas, recetas y menú, compra, sincronización y propuestas. La API autoriza cada lectura y escritura y guarda efectos y recibos de operación en una transacción. Una política de base de datos puede añadir defensa si se verifica qué rol ejecuta cada consulta.
- **Fotos.** Guardar bytes en almacenamiento privado y metadatos en la base relacional. Autorizar por la receta o el objeto visible, controlar tamaño y tipo y eliminar metadatos de ubicación al preparar imágenes. El archivo conserva una identidad estable durante reintentos. Una receta puede mostrar la foto pendiente de sincronización.
- **Planificación.** En el cliente, calcular opciones de limpieza con datos descargados, funciones deterministas y un límite de búsqueda. Al publicar, comprobar reglas, permiso y revisión en el servidor. La propuesta de menú generativa pasa por un adaptador de servidor con límite de coste, tiempo máximo y formato validado. El proveedor recibe el contexto mínimo autorizado. Nombres, títulos de eventos y diagnósticos quedan fuera del contexto propuesto. Los datos de restricciones deben revisarse antes de usar un proveedor real.
- **Límite de confianza.** El dispositivo es fuente de borradores. El servidor es autoridad para cambios compartidos. Separar almacenamiento por cuenta, purgar datos tras cierre de sesión o revocación detectada, filtrar cambios por audiencia y no registrar texto del chat, títulos privados ni restricciones en trazas. El estado local muestra qué operaciones aún no se han publicado.

| Datos | Relaciones e invariantes |
| --- | --- |
| Cuenta, relación de tutela, hogar, membresía, rol y permisos | La cuenta tiene su propia identidad. La membresía es única por cuenta y hogar. Permitir dos administradores equivalentes y preservar al menos uno. Alta y tutela tienen reglas separadas. |
| Tarea, evento, rutina, ocurrencia y relevo | Separar plantilla y ocurrencia. Clave única de ocurrencia por serie y fecha lógica. Relevo guarda cuentas implicadas, revisiones y aceptaciones. Audiencia explícita por objeto. |
| Receta, revisión, foto, menú y comida | Las revisiones de receta son inmutables. Una comida identifica su revisión, franjas y comensales. Versionar cambios. Usar unidades compatibles al combinar ingredientes. Las cantidades y conversiones se verifican con ejemplos y se conservan las no comparables por separado. |
| Compra, artículo, borrador y propuesta | Mantener procedencia de cada línea. Los artículos manuales se conservan al recalcular. Propuestas y menús publicados tienen estados distintos. Revisar si un cambio hace que una línea comprada quede desactualizada. |
| Mutación, recibo y secuencia de cambios | Identidad de mutación por cuenta y dispositivo. Eliminar o revocar genera un evento de retirada. El cursor de un usuario no revela eventos de otras cuentas. En caso de cursor vencido, recuperar una copia filtrada antes de reintentar. |

Los días del menú y las rutinas se guardan como fechas del calendario del hogar. Los eventos con hora usan instante y zona horaria identificada. Definir el comportamiento de cambios de hora y fechas omitidas antes de cerrar el contrato.

## Decisiones técnicas

| ID | Propuesta y razón | Estado |
| --- | --- | --- |
| `DEC-01` | PWA por enlace como primera prueba. Permite instalar en iPhone y compartir la beta sin pagar Apple. Probar almacenamiento de WebKit antes de consolidar el stack. Flutter y Tauri quedan para la fase nativa. | Propuesta técnica. Prueba pendiente |
| `DEC-02` | Estado local, operaciones idempotentes y sincronización explícita. La persistencia estándar documentada de Firestore no cubre por sí sola Windows y usa la última escritura en el mismo documento. | Propuesta técnica |
| `DEC-03` | Recetas con revisiones. Los cambios afectan al original y se ofrece aplicarlos a futuras comidas. Preserva compras revisadas e historial. | Propuesta técnica |
| `DEC-04` | Planificador local para limpieza. Cumple el flujo en modo avión con resultados explicables y costes previsibles. | Propuesta técnica |
| `DEC-05` | Chat generativo en línea con borrador local. Menú manual, recetas descargadas y planificador de limpieza disponibles sin red. | Decisión técnica de la beta |
| `DEC-06` | Elegir identidad, IA y tratamiento tras validar edad, datos permitidos y presupuesto para España. Usar adaptadores ficticios en pruebas. | IA: en el servidor, proveedor por decidir (18-11-2026). Identidad: decidida el 18-11-2026 (ver abajo) |
| `DEC-07` | «Solo yo» como audiencia inicial de Mi agenda. Herencia de permisos por rol, ajuste individual y exclusión explícita por elemento. Cambia una regla reversible del producto. | Propuesta |
| `DEC-08` | Relevo sin deuda por defecto. Compensación opcional con aceptación bilateral y ocurrencias concretas. | Interpretación de la última respuesta |

## Preguntas pendientes

| ID | Qué debe resolverse |
| --- | --- |
| `Q-03` | Confirmar qué historial ve cada miembro y si la memoria automática se limita a sugerir nuevas preferencias. Predeterminado propuesto: guardado explícito y editable. |
| `Q-06` | Fijar navegadores y sistemas mínimos y confirmar equipos de prueba. La beta por enlace precede a las tiendas. Firma nativa en una fase posterior. |
| `Q-07` | Confirmar nombres, capacidades y disponibilidad de los tres agentes existentes. Backend lleva provisionalmente la integración y seguridad revisa el alcance que afecta a datos. |
| `Q-08` | **Decidido por el usuario (12-11-2026), detalle en «Decisiones del usuario».** Queda validar con asesoría legal antes de altas reales. |
| `Q-09` | **Decidido por el usuario (12-11-2026), detalle en «Decisiones del usuario».** |
| `Q-12` | Confirmar el orden de entrega de las funciones posteriores, en particular hogares adicionales, recetas externas e inventario. |
| `Q-13` | Evaluar los criterios de reparto en un piloto. El orden inicial respeta restricciones, preferencias y equilibrio de minutos en ese orden. |
| `Q-14` | Resuelta para la beta. Chat generativo con conexión y borrador local. Edición de contenido y planificación de limpieza sin red. |
| `Q-15` | **Parcialmente decidido (12-11-2026): IA local, sin proveedor externo.** Pendiente: máquina donde corre el modelo y alojamiento. Ver `reviews/ia-local.md`. |
| `Q-16` | **Decidido por el usuario (12-11-2026): 30 días.** Pasado ese plazo sin conexión se oculta el contenido hasta verificar; las operaciones pendientes se conservan. |
| `Q-17` | Acordar precio mensual, hogares adicionales incluidos, cupo por plan y condiciones al cancelar. Usar valores configurables con proveedor simulado para probar el contador. |

## Decisiones del usuario (12-11-2026)

- **`Q-08` · Menores.** El usuario pide «la mejor manera posible»; se adopta la propuesta:
  - Mientras no haya validación legal, los menores existen solo como perfiles ficticios.
  - Con cuentas reales, una persona adulta del hogar crea la cuenta del menor y registra la autorización de quien ejerce la tutela (LOPDGDD art. 7 para menores de 14). La autorización se puede revocar y la revocación retira el acceso del dispositivo.
  - El menor usa su propio dispositivo con las capacidades de su rol (`canWrite` de `server/src/access.ts`).
  - Un menor puede crear un hogar propio solo con la misma autorización.
  - La facturación siempre está a nombre de una persona adulta.
  - Pendiente: validación con asesoría antes de la primera alta real.
- **`Q-09` · Restricciones alimentarias y gustos.**
  - Cada persona registra sus propias alergias y restricciones; un administrador del hogar también puede asignarlas (las de un menor las gestiona un adulto responsable).
  - Las funciones de la app que lo necesitan (menú, recetas, compra, planificador e IA local) pueden leerlas. Los miembros del hogar las ven cuando hace falta para cocinar.
  - **Nuevo requisito:** la app recuerda los gustos de cada integrante (le gusta, no le gusta, preferencias) y los usa al proponer menús. Por `Q-03`, la memoria se guarda de forma explícita y editable; la app puede sugerir preferencias nuevas y la persona las confirma.
  - Nota de privacidad: son datos de salud (RGPD art. 9). Antes de altas reales se pide consentimiento explícito al registrarlas.
- **`Q-15` · IA.** Debe ser **local** (como LM Studio), sin proveedor externo. Recomendaciones en `reviews/ia-local.md`.
- **`Q-16` · Copia sin conexión.** 30 días.

## Entornos y referencias

Arrancar con desarrollo y pruebas con datos ficticios. Preparar un entorno de publicación después de probar migraciones, restauración, reversión, control de coste y borrado de cuenta. Definir quién puede recuperar acceso y quién recibe avisos de fallos de sincronización. Registrar métricas agregadas de error y latencia. Fijar versiones y comandos reproducibles después de crear el repositorio.

Referencias oficiales consultadas el 11 de noviembre de 2026. [Flutter, destinos](https://docs.flutter.dev/reference/supported-platforms), [Flutter, persistencia SQL](https://docs.flutter.dev/app-architecture/design-patterns/sql), [Tauri, distribución](https://v2.tauri.app/distribute/), [Firestore, acceso sin red](https://firebase.google.com/docs/firestore/manage-data/enable-offline) y [Apple, trabajo en segundo plano](https://developer.apple.com/documentation/backgroundtasks/choosing-background-strategies-for-your-app).

Validar las reglas de España antes del alta real. Las fuentes de distribución, menores y almacenamiento están en [RELEASE.md](RELEASE.md). [Apple, revisión y privacidad](https://developer.apple.com/app-store/review/guidelines/#privacy), [Google Play, audiencia](https://support.google.com/googleplay/android-developer/answer/9867159?hl=es), [AESAN, información sobre alérgenos](https://aesan.gob.es/seguridad-alimentaria/informacion-alimentaria/etiquetado-sustancias) y [CDC, comidas y diabetes](https://www.cdc.gov/diabetes/healthy-eating/diabetes-meal-planning.html).

- **`DEC-06` · Identidad (decidido por el usuario, 18-11-2026).**
  - Métodos de acceso: correo y contraseña; código de 6 cifras enviado al correo; Google; Apple.
  - Llave de acceso (passkey) solo en las apps nativas (fase posterior); en la web no.
  - Condiciones: Apple exige la cuota de Apple Developer (el botón queda preparado y desactivado hasta tenerla); los códigos y la recuperación necesitan un servicio de envío de correo y un dominio (simulados hasta elegirlos).
  - Menores: siguen `Q-08` (los crea una persona adulta del hogar con autorización registrada).
  - Implementación aprobada (18-11-2026, opción A): acceso propio en el servidor, contraseñas con `scrypt`, sesión en cookie del mismo dominio, Google y Apple verificados con `jose`. Contrato en CONTRACTS.md (CON-06); esquema en `server/migrations/003_auth.sql`. Descartadas: servicio gestionado (cuotas, datos de menores fuera) y librería de autenticación (más peso, impone su esquema).
