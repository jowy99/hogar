# TASK-002 (parte B) · Requisitos para altas reales y proveedores

Actúas como **agente de seguridad**. Completa `reviews/privacy-and-access.md`: sustituye la línea «Pendiente: parte B» bajo `## Requisitos para altas reales` por el contenido de abajo. No toques el resto del documento salvo para corregir erratas. Lee `RELEASE.md` (sección «Acceso de menores en España») y de `ARCHITECTURE.md` las filas de `DEC-06`, `Q-08`, `Q-09`, `Q-15` y `Q-16` y el párrafo «Límite de confianza».

Reglas: no des asesoramiento legal ni afirmes cumplimiento; cita solo lo que ya dicen esos documentos (LOPDGDD art. 7 y RGPD arts. 8 y 9 aparecen en RELEASE.md) y marca el resto como «a validar con asesoría». Datos de salud (restricciones alimentarias, diabetes, alergias) = categoría especial (RGPD art. 9) según los documentos.

## Contenido
1. **Controles mínimos antes de la primera alta real** (lista numerada, verificable): identidad separada del modelo de roles; autorización en cada lectura y escritura del servidor; purga local al cerrar sesión o revocar; caducidad de la copia local (`Q-16`, pendiente); registro sin títulos privados, texto del chat ni restricciones; fotos sin metadatos de ubicación; borrado de cuenta; recuperación de acceso con responsable definido.
2. **Menores en España** (tabla `Pregunta`, `Por qué importa`, `Quién decide`, `Estado`): edad de consentimiento y autorización de quien ejerce la tutela; qué datos mínimos pide el alta de un menor; cómo se verifica y revoca la autorización; si un menor puede crear su propio hogar; facturación solo por adulto (propuesta). Todo «Pendiente · Q-08».
3. **Restricciones alimentarias** (`Q-09`): quién las consulta y administra; consentimiento explícito; si pueden enviarse a la IA y en qué forma (propuesta: solo etiquetas mínimas tras revisión).
4. **Proveedor de IA** (`Q-15`, `DEC-06`): lista de comprobación antes de activarlo: ubicación del tratamiento, retención y uso para entrenamiento, contrato de encargado, contexto mínimo, límite de coste, formato validado; con un proveedor simulado mientras tanto.
5. **Pruebas que deben existir antes del alta real**: tabla con los ID de la matriz (P-xx) que deben pasar en servidor real y quién las ejecuta (`TASK-004`, `TASK-009`, `TASK-011`).
6. **Entrega** (al final del documento): tarea, revisión, archivos, escenarios, resultados («revisión documental; sin pruebas en software»), riesgos pendientes y siguiente responsable (backend en `TASK-003`).
