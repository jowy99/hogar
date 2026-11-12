# TASK-002 (parte A) · Matriz de acceso y privacidad

Actúas como **agente de seguridad** del proyecto. Escribe `reviews/privacy-and-access.md` (en español de España). Lee antes `prompts/seguridad.md`, `CONTRACTS.md` (sección CON-01 y CON-02) y, de `SPEC.md`, solo las secciones que mencionen roles, audiencia, menores, caché, fotos o IA (búscalas con Grep: `rol`, `audiencia`, `menor`, `caché`, `foto`, `IA`). No inventes reglas: si algo no está decidido, escríbelo como «Pendiente» y cita la pregunta (`Q-08`, `Q-09`, `Q-15`, `Q-16`).

## Cuentas ficticias (úsalas en todos los casos)
- **Ana** (adulta, administradora del Hogar Ana) · **Bruno** (adulto, también administrador del mismo hogar) · **Leo** (adulto, miembro) · **Nora** (menor, 12 años, dispositivo propio) · **Carla** (adulta de otro hogar, sin relación).
- Evento «Dentista de Nora» con audiencia Ana y Leo. Evento personal de Leo en «Solo yo». Receta con foto subida por Ana. Restricción alimentaria de Nora (dato sensible).

## Estructura del documento
1. **Cabecera**: tarea `TASK-002`, revisión `0.1`, fecha 12 nov 2026, alcance (revisión documental con datos ficticios; nada probado en software real todavía).
2. **Principios** (5–8 viñetas) tomados de CON-01 y `CLAUDE.md`: el servidor decide; `NOT_FOUND` vs `FORBIDDEN`; los cambios de permisos no amplían el caché hasta confirmarse; los mismos límites en respuesta, caché, fotos, avisos e IA.
3. **Matriz de casos**: tabla con columnas `ID` (P-01…), `Escenario`, `Actor`, `Acción`, `Resultado esperado del servicio`, `Caché local`, `Fotos`, `Avisos`, `Entrada a la IA`, `Cómo probarlo`. Como mínimo estos escenarios:
   - Dos administradores equivalentes (Ana y Bruno); Bruno intenta quitar a Ana; impedir quitar al último administrador.
   - Exclusión individual: Leo excluido de un evento compartido con «hogar».
   - Evento «Solo yo» de Leo: qué ve Ana (solo ocupado/intervalo o nada) y qué recibe el planificador.
   - Carla pide por id un evento del Hogar Ana → `NOT_FOUND`.
   - Nora ve el evento del dentista que la menciona pero no está en su audiencia.
   - Nora intenta editar o borrar una tarea de Ana (`FORBIDDEN`).
   - Membresía de Leo revocada mientras su móvil está sin conexión: qué pasa al reconectar con la cola pendiente y con la copia local.
   - Cierre de sesión en un dispositivo compartido: purga del almacenamiento por cuenta.
   - Foto de una receta: quién puede verla y descargarla; metadatos de ubicación eliminados.
   - Restricción alimentaria de Nora: quién la ve; qué llega (o no) al proveedor de IA.
   - Petición de menú al chat: contexto mínimo; sin nombres, títulos privados ni restricciones sin revisar.
   - Aviso (notificación) de un evento con audiencia restringida: no revela el título a quien no está en la audiencia.
   - Operación repetida con el mismo `operationId` y con datos cambiados (`INVALID_OPERATION_REUSE`).
4. **Riesgos abiertos**: tabla `Riesgo`, `Impacto`, `Mitigación propuesta`, `Decisión pendiente`.

No escribas todavía la sección de alta real en España ni la de proveedores: es la parte B. Termina dejando al final un título `## Requisitos para altas reales` con la línea «Pendiente: parte B».
