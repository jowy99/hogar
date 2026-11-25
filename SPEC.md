# Especificación funcional · v0.5

La primera beta privada en España debe incluir hogar e invitaciones, roles y audiencia, agenda personal, rutinas compartidas, menú manual y por chat, recetas, compra opcional y planificación inteligente de la limpieza. Los menores deben poder usar un dispositivo propio. La posibilidad de crear su hogar se mantiene en el alcance de producto y queda sujeta al flujo de alta que corresponda. Las operaciones habituales de compra, tareas, menú, agenda y recetas con fotos deben funcionar sin red y sincronizarse al recuperarla.

**Para después del primer corte, como propuesta de alcance.** El cobro mensual para habilitar hogares adicionales, el envío de recetas a amistades, control de gastos, un módulo especializado para mascotas y una despensa cuantitativa. El recetario y la identidad se diseñan para soportar esos usos. Una rutina de paseo con hora y rotación ya sirve desde el primer corte. Compra y despensa son opcionales. El primer corte puede ofrecer «revisar si queda» sin mantener inventario cuantitativo.

## Reglas del producto

### Hogar, roles y visibilidad

- **Confirmado.** El usuario crea un hogar y lo puede usar solo. Puede invitar a otras personas y concederles el mismo rol de administrador. Los roles de partida se ajustan por acciones. Para tareas y eventos se puede elegir audiencia por roles y por personas.
- **Propuesta.** Administrador, miembro y limitado son roles iniciales. El permiso general controla qué se puede hacer en la sección. La audiencia controla quién ve un elemento. Un permiso individual puede habilitar acceso a una sección y la audiencia puede incluir o excluir a una persona concreta. La exclusión explícita tiene prioridad. La interfaz explica el acceso efectivo antes de guardar.
- **Propuesta.** Una tarea de «Mi agenda» empieza con audiencia «Solo yo». Una tarea de «Hogar» usa la audiencia habitual de su sección, que se puede restringir. Los administradores gestionan miembros y reglas del hogar. Ver una tarea requiere que su audiencia incluya al administrador. Para anunciar un examen se puede compartir el evento o solo el bloque ocupado, sin publicar deberes relacionados.
- **Confirmado y pendiente de diseño.** Un menor puede usar su dispositivo y puede gestionar un hogar propio si corresponde. Se separan edad y tutoría del rol. Alta, autorización aplicable, compartir fuera, chat y pagos se resuelven con `Q-08`. El rol de administrador de un hogar no concede privilegios de cuenta ni acceso automático a la agenda privada de otra persona.

### Rutinas y agenda

- **Confirmado.** Cada rutina decide recurrencia y asignación fija, voluntaria o rotatoria. La preferencia inicial es calendario fijo y saltar la ocurrencia omitida. Las reglas se pueden cambiar por rutina.
- **Interpretación de la última respuesta.** Un relevo puntual conserva los turnos futuros y no genera un turno adeudado por defecto. Las dos personas pueden acordar un intercambio de fechas concretas. Sus decisiones se registran por separado. El plan común confirma el cambio tras recibir las dos y comprobar que los turnos siguen disponibles. Queda por determinar si se exige una tercera aprobación para tareas designadas.
- **Decisión técnica reversible.** La primera propuesta inteligente de limpieza se calcula en el dispositivo con la disponibilidad autorizada. Primero respeta compromisos fijos, plazo, elegibilidad y rotación. Luego prefiere los tramos indicados y un reparto razonable por minutos entre personas elegibles. Entre opciones equivalentes conserva el plan existente. Si una tarea no cabe, explica el motivo y propone alternativas. Una persona revisa antes de aplicar.
- El horario «trabajo de 7 a 15» se registra como ocupado. «Prefiero tareas cortas por la tarde» es otra preferencia, editable. Los datos de disponibilidad se pueden utilizar sin copiar motivos ni títulos de eventos.

### Menú, recetas y compra

- **Propuesta para concretar comida y cena.** Son las franjas visibles por defecto. Se permiten huecos, sobras y comer fuera. Las demás franjas son configurables. Una comida puede incluir postre y tiene sus propios comensales. El número habitual del hogar sirve como punto de partida.
- **Confirmado.** Una receta incluye nombre, ingredientes con cantidades, raciones, tiempo, pasos, observaciones y fotos. Puede añadirse varias veces y escalarse al número previsto de comensales. La receta se distingue de la comida del calendario y de sus raciones efectivas.
- **Decisión técnica reversible.** Editar actualiza el recetario inmediatamente. Las comidas pasadas conservan su revisión. Una comida futura sin compra revisada puede mostrar «receta actualizada» y ofrecer adoptar los cambios. Si afecta a una compra revisada, muestra antes qué ingredientes y cantidades cambian. Mantener la versión previa es una opción. Enviar una receta a una amistad más adelante crea una copia de la revisión compartida.
- La lista puede incluir artículos manuales. En el menú para cuatro se calculan necesidades para cuatro. Si al final se cocina para más personas, ese dato puede registrarse aparte. Una anotación de despensa mantiene visible el ingrediente con «revisar si queda suficiente». Calcular un menú no descuenta existencias.
- Los miembros autorizados sugieren uno o más platos. Quien puede aprobar el menú acepta, descarta, propone una alternativa o pide otra propuesta. La aprobación comprueba que la comida conserva la revisión sobre la que se hizo la sugerencia.
- **Confirmado por el usuario (12-11-2026).** Cualquier miembro, también un menor, sugiere platos. Aprueban el menú los roles administrador y adulto. Quien sugirió puede retirar su sugerencia mientras está pendiente. Las sugerencias de miembros no necesitan IA; las propuestas generadas siguen bloqueadas por `Q-15`.

### Asistencia de IA

- **Confirmado.** Puede sugerir recetas, comidas y postres y admitir varios ajustes sobre el mismo menú. Por defecto, evita repetir un plato en una semana. Se permiten excepciones expresas. Entre semanas puede repetir, con opción para evitarlo.
- **Propuesta.** Trabajar con un borrador y cambios seleccionables. Guardar preferencias explícitas y permitir revisar o eliminar lo recordado. Distinguir «solo hoy», gustos y restricciones. Respetar platos fijados, comprobar repeticiones por receta y revisar ingredientes al cambiar un comensal o una receta. Si las reglas dejan un hueco, mostrarlo y explicar por qué.
- **Confirmado (Q-09, 12-11-2026).** Cada persona registra sus alergias y restricciones, y un administrador del hogar también puede asignarlas. Las funciones de la app que las necesitan pueden leerlas. La app recuerda los gustos de cada integrante y los usa al proponer menús; lo recordado es visible, editable y se puede borrar.
- Las alergias e intolerancias por persona se tratan como restricciones separadas. Las coincidencias conocidas se excluyen. Un ingrediente ambiguo queda pendiente de revisión. Una receta no verifica etiquetas de un producto comprado ni contacto cruzado. La interfaz evita afirmaciones médicas. «Sin azúcares añadidos» es una preferencia culinaria.
- La gestión manual y el planificador de limpieza funcionan en el dispositivo. El menú sin red permite elegir y filtrar recetas descargadas. El chat generativo requiere conexión y conserva los borradores hasta que el usuario decide enviarlos. Al reenviar se actualiza el contexto y se comprueba el cupo de IA.

### Trabajo sin conexión

| Área | Se puede hacer en el dispositivo | Efecto al sincronizar |
| --- | --- | --- |
| Compra | Añadir, editar cantidades, marcar, desmarcar, eliminar y revisar lo que ya hay. | Los miembros con acceso reciben los cambios. Marcar un artículo eliminado no lo recupera. |
| Tareas y turnos | Crear, completar, editar, configurar repeticiones y preparar un relevo. Registrar mi aceptación localmente. | Aceptaciones y reasignaciones se confirman cuando se pueden comprobar permisos, revisiones y decisiones de ambas personas. |
| Agenda | Crear o editar un evento, cambiar audiencia y guardar una intención de publicar. | La app indica que la publicación espera conexión. Los destinatarios la reciben tras validación del servidor. |
| Menú | Editar comidas y comensales, mover platos, preparar propuestas, consultar recetas descargadas y generar una compra local. | Si dos personas cambian la misma comida, se presentan los cambios incompatibles. |
| Recetas | Editar texto y adjuntar fotos locales. Ver fotos descargadas y recién adjuntadas. | Las fotos pendientes se suben con identificador estable. Se puede reintentar y revisar el estado de cada foto. |
| Cuenta y acceso | Seguir con la última sesión local autorizada y preparar cambios. | Primer acceso, invitaciones, permisos efectivos y acceso a datos nuevos se confirman con el servicio. |

Los cambios quedan guardados al cerrar la app y se sincronizan al recuperar red con la app abierta o al volver a abrirla. Una ampliación de acceso necesita confirmación del servidor. Un dispositivo desconectado puede conservar datos que ya descargó. La copia vale 30 días sin conexión (`Q-16`, confirmado); después se oculta hasta verificar, sin perder las operaciones pendientes. Ante revocación, la siguiente conexión retira el contenido y descarta la publicación de cambios sin permiso.

## Recorridos de interfaz para el prototipo

- **Hoy.** Ver mi agenda y las tareas del hogar que puedo consultar. Mostrar próximas comidas y turnos sin cubrir. Identificar el ámbito al crear un elemento.
- **Semana.** Revisar comidas, tareas y disponibilidad autorizada. En escritorio, editar con teclado y comparar varios días. En móvil, abrir un día y navegar al anterior o al siguiente sin depender de arrastrar.
- **Tareas y agenda.** Editar una ocurrencia o toda la rutina como acciones separadas. Mostrar la audiencia antes de compartir. En un relevo, enseñar quién falta por aceptar.
- **Menú y compra.** Alternar plan publicado y propuestas. Resumir el cambio de receta o raciones antes de recalcular la compra. Dar acceso rápido a marcar, desmarcar o revisar existencias.
- **Estados comunes.** Mostrar vacío, carga, error recuperable, cambios locales y conflicto con acciones concretas. Usar texto además del color. Probar lector de pantalla, foco, navegación por teclado y tamaños de letra ampliados.

### Decisiones de IA (24-11-2026)

- **Confirmado.** La IA entra en la primera beta: solo adultos y con cupo por hogar. Primero apuntar cosas y proponer el menú; después, importar recetas. Sin nombre ni personaje.
- **Confirmado (25-11-2026).** El chat es una sección propia (centro de la barra móvil y barra lateral). No se muestra IA que no funcione: hasta conectar un proveedor, el texto lo interpreta el dispositivo. Añadir a mano vive en cada lista.
- **Confirmado (25-11-2026).** El chat **solo trata cosas de la app**: compra, tareas, menú, recetas y agenda del hogar. Nada de preguntas generales (tiempo, noticias, textos, cálculos…). Cuando haya proveedor, el límite lo impone el servidor: el modelo solo puede devolver acciones de una lista cerrada, sin acceso a internet; lo que no encaje recibe una respuesta fija y no consume cupo si se detecta antes de llamar al proveedor.
- **Pendiente.** Proveedor, precio y cupo (`Q-15`, `Q-17`). Las alergias no se envían al proveedor salvo decisión expresa. Los menores, fuera hasta la revisión legal (`Q-08`).

## Requisitos y aceptación

| Requisito | Resultado | Aceptación propuesta |
| --- | --- | --- |
| `REQ-01` | Gestionar tareas. | `AC-01` Crear y completar una tarea fechada registra la ocurrencia correcta. La pantalla la conserva al reabrir. |
| `REQ-02` | Planificar menú manual. | `AC-02` Guardar varias comidas y mover una conserva el resto y permite reabrir la semana con huecos. |
| `REQ-03` | Preparar una compra opcional. | `AC-03` Pasar de una a cuatro raciones recalcula la necesidad prevista, conserva el detergente añadido a mano y deja el arroz marcado para revisar. |
| `REQ-04` | Ajustar un menú con el chat. | `AC-04` Un pedido y dos cambios muestran un borrador aplicable por partes y conservan días fijados. Un error permite continuar a mano. |
| `REQ-05` | Distribución nativa posterior en cuatro sistemas. | `AC-05` Instalar y actualizar desde Google Play, App Store y canales de descarga para Mac y Windows, y pasar los recorridos críticos cuando se decida publicar. |
| `REQ-06` | Crear hogar, invitar y asignar roles. | `AC-06` Se empieza con una persona y se incorpora una segunda con el mismo rol. Un miembro limitado ve solo lo permitido. Una cuenta externa no accede. |
| `REQ-07` | Mantener un recetario reutilizable. | `AC-07` Crear y editar una receta con todos los campos. Dos comidas usan raciones distintas. Cambiar la receta conserva lo cocinado y muestra el impacto sobre una compra revisada. |
| `REQ-08` | Gestionar datos sin conexión. | `AC-08` Editar los cinco dominios de contenido, adjuntar una foto, cerrar y reabrir en modo avión. Al volver a la red las operaciones válidas se aplican una vez. Probar revocación, reintento y edición concurrente. |
| `REQ-09` | Sugerir y moderar cambios de menú. | `AC-09` Un miembro propone dos platos. La persona autorizada puede aceptar uno, descartarlo, responder o pedir otra opción. Una propuesta sobre una comida que cambió requiere revisión. |
| `REQ-10` | Asignar y rotar rutinas por separado. | `AC-10` Una limpieza omitida conserva su calendario. Dos miembros aceptan un relevo puntual y no queda deuda por defecto. El paseo siguiente y la rotación de cocinar conservan su plan. |
| `REQ-11` | Gestionar agenda personal y audiencia por elemento. | `AC-11` Una cuenta publica un examen para un rol y excluye a una persona concreta. Esa persona no lo recibe en vistas, caché, búsqueda ni avisos. Los deberes pueden quedar en «Solo yo». |
| `REQ-12` | Aplicar variedad y restricciones alimentarias. | `AC-12` Se excluye una receta con un alérgeno conocido para un comensal. Una salsa ambigua requiere revisión. «Sopa martes y jueves» permite esa excepción. Otro plato repetido queda por corregir. |
| `REQ-13` | Reutilizar recetas entre hogares y enviar copias. | `AC-13` En una fase posterior, la edición del original se ofrece a hogares propios autorizados y conserva la versión enviada a una amistad. |
| `REQ-14` | Proponer una semana de limpieza. | `AC-14` En modo avión, el plan respeta el trabajo de 7 a 15, el próximo plazo y una rotación fija. Una limpieza que no cabe se presenta como pendiente con motivo. Se puede revisar antes de aplicar. |
| `REQ-15` | Ofrecer hogares adicionales de pago. | `AC-15` En una fase posterior, quien tiene acceso al plan crea otra casa con datos y miembros separados. |
| `REQ-16` | Dar acceso propio a menores. | `AC-16` En un entorno con el flujo de edad y autorización validado, una cuenta menor entra desde su dispositivo, realiza las acciones concedidas y puede crear hogar cuando le corresponda. El control de cuenta prevalece en acciones restringidas. |
| `REQ-17` | Limitar el chat generativo por periodo. | `AC-17` Un hogar ve el cupo y su renovación. Dos peticiones concurrentes respetan el saldo. Un reintento no duplica consumo y un fallo no agota una plaza. Al agotarlo se conserva el plan manual y la limpieza local. |
| `REQ-18` | Compartir la primera beta sin cuota de Apple. | `AC-18` Un invitado abre el enlace HTTPS, instala en iPhone y repite en los demás destinos disponibles. En iPhone real, cerrar y reabrir instalada en modo avión conserva cambios y una foto local. Una actualización no descarta la cola. |

### Ampliaciones aprobadas por el usuario (17-11-2026)

| Requisito | Resultado | Aceptación propuesta |
| --- | --- | --- |
| `REQ-19` | Proponer un menú semanal sin IA, en el dispositivo. | `AC-19` En modo avión, a partir del recetario, rellena los huecos de comida y cena sin alérgenos de los comensales, prefiere gustos confirmados, conserva platos fijados y no repite receta en la semana salvo excepción. Lo que no cabe queda como hueco con motivo. Se revisa antes de aplicar y no consume cupo de chat. |
| `REQ-20` | Modo supermercado. | `AC-20` La compra se agrupa por pasillo (frutas y verduras, frescos, despensa, limpieza, otros), deja lo comprado al final, mantiene la pantalla encendida cuando el navegador lo permite y funciona sin red. |
| `REQ-21` | Modo cocina. | `AC-21` Una receta se abre a pantalla completa, paso a paso, con letra grande, raciones escaladas y temporizadores detectados en el texto («20 min»). Funciona sin red. |
| `REQ-22` | Reparto justo de tareas. | `AC-22` Un panel muestra los minutos asignados y completados por persona en la semana, con texto además del color, y respeta la audiencia de cada tarea. |
| `REQ-23` | Plantillas de semana. | `AC-23` Guardar el menú de una semana como plantilla y aplicarla a otra crea comidas nuevas sin tocar las existentes salvo confirmación. |
| `REQ-24` | Pedir o apuntar con lenguaje natural (aprobado el 24-11-2026). | `AC-24` «Falta leche, el jueves cenamos tortilla y que Leo pasee al perro mañana» propone tres cosas editables. Nada se guarda sin confirmar. Sin conexión o sin cupo, el dispositivo interpreta lo sencillo y siguen los accesos a mano. Un hueco de menú ocupado avisa. Un menor solo puede añadir a la compra. |

España está confirmado como mercado inicial. El alta y el tratamiento de datos reales siguen pendientes. Ver preguntas en [ARCHITECTURE.md](ARCHITECTURE.md). Los casos de menores se ensayan con perfiles ficticios hasta resolver el flujo.
