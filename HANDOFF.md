# Traspaso · v0.5

**Situación.** Proyecto definido en borrador, sin repositorio ni implementación. Hay tres agentes declarados por el usuario. El rol de integración se asigna provisionalmente a backend. El manifiesto identifica roles de trabajo y no configura agentes de Claude Code.

**Para empezar una sesión.** Coloca este paquete en la raíz del repositorio cuando exista. Pide al agente que lea `CLAUDE.md`, `PROJECT.md`, su prompt y la tarea en `project.json`. Se puede usar un mensaje como el siguiente.

> Usa mi agente frontend para TASK-001 de project.json. Lee CLAUDE.md, PROJECT.md y prompts/frontend.md. Prueba la PWA en un iPhone desde su icono y en los otros destinos. Usa datos ficticios, prueba modo avión y entrega evidencia por plataforma.

Este ejemplo debe usarse cuando el usuario decida iniciar el trabajo de prototipo. El siguiente trabajo de definición es validar alta de menores en España y fijar presupuesto y cupos. El chat generativo requiere conexión. Frontend puede preparar la prueba técnica y seguridad la revisión ficticia sin esperar esas respuestas.

**Para retomar.** Lee la última revisión y los informes de la tarea. Comprueba los resultados y el estado en el manifiesto. Si faltan un equipo, un contrato o una decisión, registra qué caso queda sin verificar. Cada entrega incluye el siguiente responsable.

Referencia consultada el 11 de noviembre de 2026. [Instrucciones persistentes de Claude Code](https://code.claude.com/docs/en/memory).

## Estado de TASK-001 · 11 nov 2026
- **En curso.** Prototipo PWA en `prototype/` (Vite, React, TypeScript, IndexedDB, vite-plugin-pwa). Lógica reutilizable en `prototype/src/core/`. Diseño: «Mesa de casa», patrones en `prototype/docs/PATRONES-UI.md`.
- **Comprobado en simulación:** 84 tests unitarios y 10 E2E (Chromium y WebKit): edición y foto persisten tras recargar sin red; la cola sobrevive a recargas y a una actualización de la app (AC-18); Tab llega a casillas y botones también en WebKit.
- **Sin comprobar:** iPhone real instalado desde la pantalla de inicio, Mac, Windows y Android (guion en `reviews/platforms.md`). Requiere publicar `prototype/dist/` en un servidor HTTPS.
- **Pendiente conocido:** el servidor simulado vive en memoria y se reconstruye al recargar.
- **Siguiente responsable:** usuario (publicar y probar en iPhone) → frontend (corregir hallazgos).

## Estado · 12 nov 2026
- Rama de trabajo `feat/task-001-prototipo`; un commit por bloque revisado.
- `TASK-002` en revisión: `reviews/privacy-and-access.md` (matriz P-01a…P-15 y requisitos para altas reales). Documental.
- `TASK-003` en curso, adelantada a petición del usuario: `contracts/` (JSON Schema de CON-01 a CON-05, 31 fixtures, tipos TypeScript generados) y `reviews/stack.md` (propuesta pendiente de la prueba en iPhone). Arranque en `README.md`.
- `TASK-004` en revisión, adelantada a petición del usuario: `server/` con push, pull, permisos y fotos; 59 pruebas con `npm test`. Informe en `reviews/service-sync.md`.
- Decididos por el usuario: `Q-08` (propuesta adoptada, falta asesoría), `Q-09` (más memoria de gustos), `Q-15` parcial (IA local, `reviews/ia-local.md`) y `Q-16` (30 días). Detalle en `ARCHITECTURE.md`.
- Pendiente del usuario: prueba en iPhone (`TASK-001`), máquina para la IA y confirmar si su alojamiento admite Node.
- Perfil de comensal (`Q-09`) hecho en contratos, servidor (76+ pruebas) y cliente (pantalla en Ajustes > Comensales).
- `TASK-005` en curso: modelo del cliente alineado con el contrato, UUID con migración de IndexedDB v2, adaptador HTTP (push y pull). Falta aplicar el pull en la copia local (F3b), fotos en dos pasos (F4), caducidad de 30 días (F5) y conectar el adaptador real en la app.

## Estado · 12 nov 2026 (noche)
- **Hecho:** REQ-09 (sugerencias de menú) terminado: regla de aprobación, contrato, servidor S8, lógica F14, pantalla F15 y E2E. REQ-11 (audiencia de eventos) terminado: `audience.json` corregido, IndexedDB v3, hoja «Quién lo ve», eventos en Semana y E2E. Dirección visual «Mesa de casa» (crema, ciruela, terracota, New York) aplicada en toda la app, commit `b91f22c`.
- **Hecho:** 224 unitarias, 18 E2E simuladas, 8 E2E contra servidor real; 84 en servidor; 38 en contratos.
- **Bloqueado:** Propuestas de IA ( REQ-09 parcial) por Q-15: falta elegir la máquina para la IA local. Chat con cupo (REQ-17) bloqueado por Q-17: pendiente fijar precio y cupo.
- **Acción del usuario:** probar en iPhone con `npm run paquete` y seguir `DESPLIEGUE.md`; elegir la máquina para IA local (Q-15); fijar precio y cupo del chat (Q-17).

## Estado · 17 nov 2026
- **Método:** claude-local (modelo local) implementa por encargos pequeños en `encargos/`, con un motor continuo (`scripts/motor.sh`, cola en `encargos/cola.txt`, parar con `touch encargos/PARAR`). Cada bloque se revisa (lógica, pruebas y captura a 390 px) antes de su commit.
- **Hecho:**
  - TASK-007 REQ-14: planificador de limpieza en el dispositivo, huecos libres sin copiar títulos y hoja «Plan de limpieza» en Rutinas (desde hoy, explica rotación y relevos).
  - REQ-12: revisión del menú (alérgenos, ingredientes a revisar, repeticiones) con avisos agrupados en Menú.
  - REQ-19: menú automático sin IA con hoja «Proponer semana» y «Permitir repetir platos».
  - REQ-21: modo cocina (paso a paso, temporizadores desde el texto, pantalla encendida).
  - REQ-20: modo súper (compra por pasillos, pantalla encendida).
  - REQ-22: panel «Reparto» en Tareas.
  - REQ-23: plantillas de semana (provisional en el dispositivo).
  - Comidas completas: cocinar, sobras o fuera, postre y comensales; la compra suma solo lo cocinado.
  - Rediseño de Recetas con los patrones de `prototype/docs/PATRONES-UI.md`: catálogo con búsqueda y filtros, tarjetas con ilustración por tipo y detalle con teselas y pestañas.
  - `e2e/responsive.spec.ts`: 48 casos, 8 vistas × 6 anchos, en verde.
- **Pruebas:** 400 unitarias en el cliente (`src/core`, 26 archivos); 124 en el servidor.
- **Pendiente de decisión:**
  - Versiones de receta para que las comidas pasadas conserven la suya (AC-07): hoy no se guardan revisiones antiguas.
  - Sincronizar plantillas: hace falta un tipo nuevo en `operation.json`.
  - El contrato `meal.json` no coincide con el modelo del cliente (franja y comensales); se resuelve en TASK-010.

## Seguridad · 17 nov 2026
- Auditoría PRE-DEPLOY (agente web-security-auditor, solo lectura): 1 crítica, 1 alta, 3 medias, 5 bajas. El informe completo no se guardó en `reviews/` porque la protección del auditor bloqueó la escritura; está pendiente de que el usuario decida dónde guardarlo.
- Corregidos: S-01 (identidad de prueba solo con `ALLOW_TEST_IDENTITY=1`, servidor en 127.0.0.1; commit dc7d618) y S-02 (audiencia validada al crear y actualizar; `canSee` falla cerrado; 118 pruebas en servidor). S-06 (errores 500 sin detalle; id reutilizado devuelve VALIDATION_FAILED) y S-09 (nosniff y CSP en fotos; cabeceras de seguridad en .htaccess de la PWA); 120 pruebas.
- Pendientes para `TASK-011`: S-03 (esquema por tipo y campos inmutables para menores en `update`), S-04 (fotos PNG/HEIC con metadatos; recodificar o rechazar), S-05 (retiradas al cambiar rol o audiencia por rol), S-08 (límites de tasa y cuota), S-10 (caducidad de la copia local con datos sin cifrar, depende de Q-16).
- Decisión de producto abierta: los perfiles con alergias (datos de salud) son visibles para todos los miembros, menores incluidos.
- Si solo se publica la PWA en modo demo (sin `VITE_SYNC_URL`), S-01 a S-08 no aplican.
- Recomendación pendiente de decisión (S-04): el cliente siempre recomprime las fotos a JPEG; propongo limitar `contracts/schemas/attachment.json` a `image/jpeg` y que el servidor rechace PNG y HEIC (hoy se guardan con sus metadatos). La limpieza de JPEG se endurece en `TASK-011-SEC4`.

## Decisiones del usuario · 18 nov 2026
- Fotos: optimizadas; el contrato y el servidor aceptan solo JPEG (la app ya recomprime a ≤ 1600 px y ~500 KB). Cierra S-04.
- Perfiles con alergias: visibles para todos los miembros, menores incluidos. Decisión de producto cerrada.
- Versiones de receta (AC-07): se guardan revisiones para que las comidas pasadas conserven la suya.
- IA (Q-15): irá en el servidor; proveedor por decidir (recomendación: API con cupo por hogar). Precio y cupo (Q-17): pendiente del usuario.
- Alojamiento: admite Node.
