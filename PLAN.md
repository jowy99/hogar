# Plan de entrega · v0.5

Backend ejerce provisionalmente de integrador. Cada agente trabaja en las rutas de su tarea en [project.json](project.json). El propietario de un contrato revisa los cambios que afecten a otros agentes. Un cambio de contrato actualiza esquema, muestras y pruebas de consumidores antes de retomar trabajo dependiente.

| Tarea | Entrega observable y condición de inicio |
| --- | --- |
| `TASK-001` | Prueba de PWA por enlace HTTPS con datos ficticios. Empezar por iPhone instalado y repetir en otros destinos. Comprobar edición, foto, reapertura sin red, actualización y conflicto. Registrar equipos, builds, resultados y versiones observadas. Si falta un entorno, dejar el destino como no comprobado. No requiere decidir mercado ni proveedor. |
| `TASK-002` | Revisión de privacidad, visibilidad, menores, acceso sin conexión y proveedor. Con datos ficticios, redactar una matriz de acciones y pruebas. Fijar requisitos de alta real para España. Puede ejecutarse con la prueba de plataforma. |
| `TASK-003` | Fijar el primer stack y la revisión de contratos con evidencia de la prueba y de seguridad. Preparar esquemas y muestras, casos de rechazo y procedimientos de arranque. Esquemas de pruebas ficticias pueden preceder al diseño de alta real. |
| `TASK-004` | Implementar identidad de prueba, roles, audiencia, validación de cambios, recibos de sincronización y subida de fotos en servidor. Verificar con pruebas de contrato y dos identidades ficticias. |
| `TASK-005` | Construir interfaz y estado local con muestras del contrato. Probar flujos de tarea, menú, receta, compra y agenda en modo avión y tras cerrar. La prueba con servidor real se integra después. |
| `TASK-006` | Implementar tareas, calendario, rutinas, relevos y reglas de publicación. Verificar dos aceptaciones, ocurrencias omitidas y audiencias. El planificador local vive en el cliente. |
| `TASK-007` | Implementar el planificador local de limpieza y aplicar propuestas mediante operaciones del contrato. Verificar explicaciones, horarios privados, rotación y falta de huecos. |
| `TASK-008` | Implementar recetas, revisión de cantidades, cupo semanal y propuestas de menú con proveedor simulado. Acordar uso real de IA antes de activar un proveedor. Verificar cambios parciales, repetición, alérgenos y control de revisiones. |
| `TASK-009` | Revisar el flujo de alta de menores en España, recuperación y cierre de cuenta, caducidad de acceso local y controles de privacidad del proveedor. Entregar reglas verificables para las dos tareas que implementan el flujo. |
| `TASK-011` | Implementar las políticas validadas de cuenta, acceso local y proveedor en el servidor. Probar alta autorizada y rechazada, recuperación, borrado y revocación. Las pruebas con un proveedor externo necesitan la configuración y autorización correspondientes. |
| `TASK-012` | Implementar el flujo de cuenta en el cliente y los avisos de caducidad o renovación de acceso. Usar fixtures de `TASK-011` para probar el acceso desde un dispositivo propio y su revocación. |
| `TASK-010` | Integrar cliente y servidor con dos dispositivos, revisar casos cruzados, comprobar instalación por enlace, actualización y cupos y preparar un informe de beta. Hace falta acceso a cada entorno de pruebas. |

Después de `TASK-003`, las tareas de servidor `TASK-004` y de cliente `TASK-005` pueden empezar en paralelo. Las etapas posteriores se ejecutan en el orden del manifiesto. La distribución nativa, la facturación real y los módulos posteriores se planificarán al acordar su alcance y presupuesto.

## Criterio común de entrega

Identificar tarea y revisión. Anotar archivos, contratos consumidos, verificación realizada, evidencia y límites. Cada criterio se evalúa en la tarea que puede probarlo. Las verificaciones de mocks y del servicio aislado no se contabilizan como integración. Si un cambio depende de una decisión de producto, registrar la pregunta y avanzar solo en lo independiente.
