# Organizador del hogar

**Revisión v0.5 · Borrador para Claude Code.** Aplicación para preparar la semana del hogar, organizar tareas propias o compartidas, planificar comidas y coordinar la compra. Debe servir cuando vive una sola persona y al incorporar a otros miembros. Primera distribución en España para uso propio y personas invitadas, sin pagar la membresía de Apple por ahora. La propuesta es una beta web instalable en iPhone, Android, macOS y Windows. Google Play, App Store y descargas nativas quedan como metas posteriores.

| Documento | Para qué leerlo |
| --- | --- |
| [SPEC.md](SPEC.md) | Alcance, reglas confirmadas y propuestas, requisitos y aceptación. |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Candidatos técnicos, límites de confianza y decisiones pendientes. |
| [RELEASE.md](RELEASE.md) | Beta privada, instalación y modelo de suscripción. |
| [CONTRACTS.md](CONTRACTS.md) | Contratos de trabajo para acceso, sincronización, agenda y propuestas. |
| [PLAN.md](PLAN.md) y [project.json](project.json) | Tareas, dependencias, propietarios y zonas de trabajo. |
| [VALIDATION.md](VALIDATION.md) y [HANDOFF.md](HANDOFF.md) | Evidencia, decisiones abiertas y arranque de una sesión. |
| [CLAUDE.md](CLAUDE.md) y [prompts](prompts/) | Instrucciones comunes y encargos para frontend, backend y seguridad. |

**Escenario de referencia.** Una persona crea su hogar. Invita a otra persona adulta y a un menor con permisos distintos. Comparte un evento del calendario con una audiencia elegida, prepara comidas y cenas con platos guardados y solicita al chat cambiar el jueves. El planificador de limpieza le propone un hueco usando disponibilidad. En el supermercado cambia la lista sin red y otro miembro recibe los cambios cuando se sincroniza.

**Primera tarea propuesta.** `TASK-001` prepara una prueba de datos ficticios, sin cuentas reales ni proveedor de IA. El objetivo es abrir una PWA instalada por enlace, comprobar persistencia en iPhone real y repetir el flujo en los otros tres destinos. Las demás tareas esperan sus dependencias. Antes de incorporar menores reales o activar el proveedor, validar el alta en España, el tratamiento de restricciones y el presupuesto. La edición y el planificador de limpieza funcionan localmente. El chat generativo requiere conexión.

Los requisitos y decisiones provienen de la entrevista, incluidas las siete respuestas de la última ronda. Los valores por defecto que propuso el equipo están marcados en la especificación. No hay repositorio, aplicación, cuentas de publicación ni comprobaciones en dispositivos en esta entrega.
