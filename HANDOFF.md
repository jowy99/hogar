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
- S-03 resuelto el 18-11: esquema por tipo en `push.ts` (CON-02), asignado miembro del hogar, dueño del evento fijo y menores sin reasignar tareas. 246 pruebas del servidor y 22/22 e2e contra el servidor.
- S-05 resuelto el 18-11: el cursor de pull guarda rol y hogar; si cambian, el pull devuelve copia completa con `cursorExpired` y el dispositivo retira lo que ya no ve.
- S-08 resuelto el 18-11: límites por cuenta en sync y fotos (429) y cupo de fotos por receta y hogar (413), en `DEFAULT_USAGE_LIMITS` de `server/src/app.ts`. Los límites viven en memoria: con varias instancias habría que llevarlos a la base de datos o a Redis.
- F-0005 resuelto el 18-11: `POST /auth/oauth/nonce` y comprobación del nonce con cookie de un solo uso en Google y Apple. Falta conectar el botón de la app con Google Identity Services cuando haya `GOOGLE_CLIENT_ID`.
- Pendientes para `TASK-011`: S-04 (fotos PNG/HEIC con metadatos; recodificar o rechazar), S-05 (retiradas al cambiar rol o audiencia por rol), S-08 (límites de tasa y cuota), S-10 (caducidad de la copia local con datos sin cifrar, depende de Q-16).
- Decisión de producto abierta: los perfiles con alergias (datos de salud) son visibles para todos los miembros, menores incluidos.
- Si solo se publica la PWA en modo demo (sin `VITE_SYNC_URL`), S-01 a S-08 no aplican.
- Recomendación pendiente de decisión (S-04): el cliente siempre recomprime las fotos a JPEG; propongo limitar `contracts/schemas/attachment.json` a `image/jpeg` y que el servidor rechace PNG y HEIC (hoy se guardan con sus metadatos). La limpieza de JPEG se endurece en `TASK-011-SEC4`.

## Decisiones del usuario · 18 nov 2026
- Fotos: optimizadas; el contrato y el servidor aceptan solo JPEG (la app ya recomprime a ≤ 1600 px y ~500 KB). Cierra S-04.
- Perfiles con alergias: visibles para todos los miembros, menores incluidos. Decisión de producto cerrada.
- Versiones de receta (AC-07): se guardan revisiones para que las comidas pasadas conserven la suya.
- IA (Q-15): irá en el servidor; proveedor por decidir (recomendación: API con cupo por hogar). Precio y cupo (Q-17): pendiente del usuario.
- Alojamiento: admite Node.

## Estado · 18 nov 2026 (tarde)
- **Acceso real (TASK-011/012, CON-06):** servidor con registro en dos pasos (la cuenta nace al confirmar el código), contraseña, código por correo, Google/Apple (se activan con `GOOGLE_CLIENT_ID`/`APPLE_CLIENT_ID`), olvido y cambio de contraseña, sesión por cookie `sid`. La app usa el servidor si hay `VITE_SYNC_URL`; si no, el proveedor simulado (demo). Variables en `server/.env.example`.
- **Auditoría R-0001** (`.claude/agent-memory-local/web-security-auditor/reports/R-0001-pre-deploy.md`): corregidos F-0001 (alta), F-0002, F-0003, F-0004, F-0006, F-0007, F-0008 y F-0009. **Pendiente F-0005** (nonce en Google/Apple) al conectar sus botones; falta pantalla para `#restablecer=`.
- **Hogares (TASK-016, CON-07):** crear hogar, invitar por enlace (7 días, un uso), aceptar, roles, salir; nunca sin admin. Pantalla «Tu hogar» para cuentas sin hogar. Base local separada por cuenta y hogar; al cerrar sesión se borra. Menores fuera hasta REQ-16.
- **Semanas reales (TASK-015):** «hoy» es la fecha del dispositivo (`VITE_FAKE_TODAY` en pruebas) y se puede cambiar de semana.
- **Verificación:** servidor 208 pruebas; app 491 unitarias, 71/71 e2e simuladas y 10/10 contra el servidor real (Chromium). Safari sin pasar en esta tanda.
- **Motor de claude-local:** los repasos automáticos son de solo lectura (`scripts/claude-local-repaso.sh`) tras reescribir uno código que no debía.
- **Pendiente:** sección «Hogar» en Ajustes (H5, en curso)

## Estado · 19 nov 2026
- **Hecho:** repaso de UI de Hoy, Menú y hojas (commit 84405f1): avisos del menú por gravedad (⚠ alérgeno, ? revisar, ↻ repetición), banner que solo cuenta lo que hay que comprobar, cena compacta sin foto en escritorio, «Momento» junto a «Día». 493 unitarias y e2e en verde.
- **claude-pc** (modelo del PC con Windows): descartado para el proyecto; un encargo de un archivo tardó 3 h 27 min y acabó con «Autocompact is thrashing».
- **Pendiente del usuario:** limitar el contexto de claude-local a 65 536 (`CLAUDE_CODE_MAX_CONTEXT_TOKENS`); si un menor puede editar su tarea o solo marcarla hecha; `GOOGLE_CLIENT_ID`.
- **Siguiente:** S-10, despliegue HTTPS, textos legales, versiones de receta, conflictos de edición y menores (REQ-16)., pantalla de restablecer contraseña, F-0005, despliegue HTTPS (TASK-010, con `TRUST_PROXY` si hay proxy), avisos, textos legales, Lighthouse y lector de pantalla.

## Estado · 20 nov 2026
- **Hecho AC-07 (versiones de receta):** campo opcional `revisions` en `recipe.json` (máx. 20). Al editar se guarda la versión sustituida (una por día, `core/recipeRevisions.ts`); la compra y la receta abierta desde una comida pasada usan la versión de su fecha, con aviso «Así era la receta el lunes 9» y sin editar. Al guardar una receta, aviso con el cambio en la compra de las próximas comidas (`core/shoppingImpact.ts`). Cantidades con `core/amount.ts` (compartido con Compra).
- **Método:** cuatro encargos de claude-local (R1-R4, de 1 a 3 minutos cada uno), revisados; corregida una prueba floja y el texto del aviso tras las capturas.
- **Pruebas:** 521 unitarias, 250 del servidor, 45 de contratos; e2e `versiones-receta` y `compra` en Chromium y WebKit.
- **Sin hacer:** las comidas de hoy usan ya la versión nueva aunque estén cocinadas; si hace falta, marcar «cocinada» para fijar la versión.

## Estado · 20 nov 2026 (tarde)
- **Repaso con claude-local** (motor pausado con `encargos/PARAR`; quedan 52 de 137 archivos: `core/`, algunas pantallas cambiadas y `state/auth*`). Para seguir: borrar `encargos/PARAR` y lanzar `scripts/motor.sh`.
- **Corregido hoy:** cursor de pull que podía saltarse cambios (`server/src/sync/pull.ts`), migraciones en transacción, OIDC (correo vacío y `azp`), registro simultáneo de fotos, duplicados de menú en la compra, «Restablecer datos» en otra semana, hojas a 320 px, añadir tarea desde Tareas, Recetas en tablet, Compra en escritorio, recetas sin pasos, plantillas con confirmación, errores con estilo de error, salida al perder el acceso, descripción de audiencia.
- **Cuenta de pruebas (demo):** `prueba@ejemplo.es` / `probando la casa 2026`.
- **Pruebas:** app 528, servidor 252, e2e 144/144 y 24/24 contra servidor.
- **Aprendido:** los repasos de claude-local dan muchos falsos positivos (sobre todo en seguridad); cada hallazgo se verifica antes de arreglarlo.
- **Pendiente del usuario:** limitar el contexto de claude-local a 65 536; si un menor puede editar su tarea o solo marcarla hecha.

## Estado · 23 nov 2026
- **Aspecto:** nueve temas en tres estilos (Postal, Mosaico, Revista), por persona, claro y oscuro. Colores generados y comprobados por `prototype/scripts/temas.mjs`; formas y composición en `src/themes/estilos.css`; paisaje en `ui/Scene`; platos en `ui/RecipeArt`. Referencia aprobada: `prototype/docs/bocetos/2026-11-23-estilos` (tag `estilos-v1`).
- **Hecho:** editar tareas, rutinas personalizables (repetición, hora por día, turnos, excepciones), arrastrar en Menú, Tareas, Semana, Compra y editor de receta (`ui/drag`), añadir rápido en móvil, color por receta, Ajustes por secciones, volver al origen desde una receta.
- **Hogar (CON-08):** @usuario, enlace directo, código con aprobación, avisos en app, correo y push, elegir hogar al abrir, sincronización automática cada 10 segundos.
- **Probar con servidor real:** `scripts/casa.sh` → http://localhost:5174; correos en http://localhost:8787/test/mailbox. Datos en `server/.data`; `scripts/casa.sh limpio` los borra.
- **Corregido de paso:** transacciones que se mezclaban entre peticiones (`server/src/db.ts`), modo cocina bajo la navegación, cucharadas y mililitros duplicados en la compra, cambios que nunca se enviaban solos.
- **Pruebas:** 581 unitarias, 284 del servidor, 45 de contratos, 180 E2E (Chromium y WebKit) y 26 contra servidor real. Lighthouse: móvil 95/100/100/100, escritorio 100 en las cuatro.
- **Sin probar:** push en un dispositivo real, lector de pantalla, iPhone, Android y Windows. El arrastre táctil se limita a los asideros del editor de receta: en el resto choca con desplazar y deslizar, y se usa «Pasar a…», «Subir» y «Bajar» o la hoja de edición.
- **Siguiente:** `reviews/plan-mejora-2026-11-23.md`.
- **claude-local:** bien en pantallas con patrón y lógica acotada; mal en fechas (mezcló local y UTC), pruebas entre cuentas (una base de datos por cuenta) y hooks de React (instantáneas nuevas en cada render). Los encargos de pruebas largas se le atascan: mejor menos de 10 casos.

## Estado · 24 nov 2026
- **Etapa:** auditoría y perfeccionamiento pantalla por pantalla. Inventario, hoja de ruta y seguimiento en `CONTEXTO.md`; bocetos en `prototype/docs/bocetos/2026-11-24-navbar/`.
- **E6 cerrado** con E6B (`d74b493`). **Navbar, dirección A (elegida por el usuario):** N1 altura en un token (`2f98fc1`), N2 cristal (`788727b`), N3 lente (`c975372`), N4 y N4B encoger al bajar (`634ad58`, `a7e5aaa`). Sustituye a E7, que no se lanza. Pendiente de aprobación del usuario.
- **Pruebas:** 588 unitarias y 180/180 E2E tras N4B. Revisado en Chromium y WebKit simulados: contraste mínimo 5,10 (pestaña activa) y 9,29 (9 temas, claro y oscuro, medido en N2), 320 a 820 px, teclado, movimiento reducido, colores forzados. Sin fotogramas largos con CPU x4 en Chromium. **Sin probar:** iPhone real, VoiceOver, Safari real.
- **Pendiente del navbar:** N5 (Cocinar, + en horizontal, iconos rellenos) y N6 (escritorio, `PATRONES-UI.md` y `REGLAS-UI.md`, que aún piden barra opaca).
- **Vistos y sin corregir:** texto «Añadir foto» recortado en la receta; plato que tapa el nombre a 320 px en mosaico y azafrán mezclado (D2B); tipos del servidor (`people-routes.test.ts:520`); `ui.sh` no vigila la raíz.
- **Pedido por el usuario:** enlazar el calendario con Google y Apple, estudio de mejoras con búsqueda en internet, repaso de espaciados y colores con las skills.
- **Tarde del 24 (usuario fuera, avanzar con lo aprobado):** D2B y D2C (Hoy a 320 px), T1 (tipos del servidor), C1 y C1B (añadir varios artículos), K1-K3 (calendario CON-09: servidor y hoja en Ajustes › Cuenta), N5 (receta, horizontal, icono activo), E2B (filtros), P1 (fallos del repaso). `ui.sh` vigila también servidor y contratos y no deja editar documentos.
- **Pruebas:** E2E 182/182; con servidor real, 23 de 26: `fotos.spec.ts` falla en los dos navegadores por un selector anterior al rediseño (F3) y `agenda.spec.ts` falló una vez en WebKit y pasó al repetir (vigilar). **Sin probar:** suscripción real en Google y Apple (hace falta HTTPS), hoja del calendario vista en pantalla.
- **Menores:** ya solo podían marcar sus tareas (`onlyDoneChanged`, P-07).
- **Conocido:** quien sale del hogar y vuelve recupera su enlace de calendario anterior; `danger` sobre `fill` en Océano oscuro (4,38) necesita `temas.mjs`.
- **Siguiente:** respuestas a `reviews/estudio-mejoras-2026-11-24.md` §5; F3; E3, E4, N6; repaso de Hoy.
- **Noche del 24, dirección «Aire» (aprobada por el usuario: paisaje solo en Hoy, nueve acentos sobre la misma base, una tipografía, Apple oculto en el acceso):** N7 barra compacta, H1 y H1B hojas, C2 formulario de artículo, K4 y K4B botones de marca, A1 a A4 color y apariencia, P2 y P2B Semana y Proponer semana. El patrón de color (tokens y Hoy) lo hizo el director en una copia y se integró como parche; `RecipeEditorSheet.css` (`b3951ca`), una línea directa.
- **Pruebas:** E2E 182/182; con servidor, 25 de 26: `agenda.spec.ts` falla a veces en WebKit dentro del conjunto y pasó 3 de 3 sola. Contraste mínimo de la barra 4,63 (9 temas, claro y oscuro, Chromium y WebKit).
- **Pendiente:** visto bueno de Hoy; después Tareas, Menú (texto pequeño en escritorio), Compra y Recetas (E3). Prueba intermitente de agenda. Botón + sobre el contenido. `ui.sh` y el estado `stash@{0}` (copia de E6, ya confirmado) se pueden limpiar.
- **B1:** el + pasa a la cabecera, junto al avatar (a prueba, pedido por el usuario); retirado `QuickAdd`. **Cena en grande** en los seis temas sin paisaje. **Y1:** «Sincronizar ahora» ya no se pierde si hay otra en marcha (`core/sync/singleFlight.ts`).
- **Agenda intermitente (WebKit):** tras Y1, 1 fallo en 11 vueltas completas; sin capturar la causa.
- **Pedir (REQ-24), opción 1 elegida por el usuario:** I1 (`core/interpret.ts`, local, sin red), I2 (`screens/Ask`), I3 (centro de la barra, Recetas dentro de Menú, fila «Añadir», sin + en la cabecera), I4. Las hojas cerradas ya no dejan su contenido en la página.
- **Pantallas grandes:** G1 (barra lateral y campo ⌘K), G2 (Hoy a dos y tres columnas), G3 (remates) y E3 (desde 768 px «Cocinar» estaba oculto sin alternativa; corregido con prueba).
- **Pruebas:** 621 unitarias y E2E 192/192. Escritorio visto solo en Chromium. Sin repetir con servidor real.
- **Pendiente:** visto bueno del usuario; boceto de Menú y Recetas en grande; hueco bajo las comidas de Hoy; plato sin centrar en la receta a 768 px; frases que se entienden mal («Leo, saca la basura», «… y el viernes pizza»).
- **Parado por el usuario la noche del 24.** Hechos y confirmados: G4 y G5 (Hoy sin hueco, receta en tableta; E2E 192/192) y R1 (fechas cortas, añadir por día en Semana y fila en Recetas; pasa sus E2E, **sin mirar en pantalla** ni E2E completas).
- **A medias, sin confirmar en el árbol:** R2 (atrás como en iOS, Acerca de, versión real); copia en `encargos/parches/TASK-026-R2.a-medias.patch`. Falla `responsive.spec.ts` en `#ajustes/*`: el título oculto a 1 px se detecta como texto cortado. Arreglo: aplicar la clase `vh` (la prueba ya la admite) en vez de la regla nueva de `.ios-top.inline + .large`. El icono de la app es una casa burdeos que no casa con la marca actual: no usarlo en Acerca de, usar la marca de cuatro cuadros.
- **Al retomar:** `scripts/ui.sh` exige el árbol limpio. Esperan respuesta: hoja de pedir (1, 2 o 3; recomendada la 2) y bocetos de Menú y Recetas en grande.
- **25 nov:** R2 (atrás redondo, título en la barra, Acerca de, versión real `0.5.0` + compilación + fecha), M1 y M2 (Menú y Recetas en grande), Q1 (el centro es «Añadir» con nombre; opciones explicadas; lo escrito se entiende al momento, sin paso intermedio; Tareas sin botón gigante; vacíos rediseñados) y Q2. E2E 192/192; visto en Chromium y, Añadir, también en WebKit simulado. Sin repetir con servidor real ni en dispositivos. El usuario rechazó las tres propuestas de «Pedir» porque no se entendía para qué servía.
- **B2 (pedido por el usuario):** barra sin letras, iconos redibujados (`home`, `tasks`, `fork`, `cart`), lente y + iguales (56×46). E2E 194/194; contraste mínimo del icono activo 4,38 (Azafrán claro sobre el peor fondo; para iconos se exige 3) y del + 5,60, en 9 temas y dos modos, Chromium.
- **X1 (25 nov, elegido por el usuario):** el centro es el chat (`screens/Chat`, `ChatProposals`, `useChatViewport`), a pantalla completa en móvil y panel a la derecha en escritorio. Sin proveedor de IA: entiende en el dispositivo (`core/interpret`) y dice lo que no sabe hacer; preguntas y saludos no se apuntan. Menores sin chat. Iconos de la barra: Hoy con cuatro cuadros, lista y carro (Solar), cubiertos (Phosphor) y burbuja con destello (Fluent). Icono de la app: cuatro cuadros, **provisional** (al usuario no le gusta; la marca se revisará). La conversación no se guarda al recargar.
- **Pruebas X1:** E2E 194/194. Contraste del color pleno del icono activo 4,38 y del chat 5,60 (nueve temas, dos modos); el segundo tono (50 %) no cuenta. Sin probar: teclado real de iPhone, VoiceOver, servidor real.
- **X2 (elegido por el usuario):** el chat es la sección `#chat`: pantalla completa en móvil (sin barra; cerrar vuelve a la sección anterior) y página con fichas en pantallas grandes; desaparece el campo de arriba. **Solo cosas de la casa** (regla en `SPEC.md`, Decisiones de IA): hoy se filtra en `core/interpret` con una lista, no exhaustiva. Paisaje de escritorio de 400 a 350 px. E2E 208/208. `claude-local` cambió `App.tsx` y `Chat.tsx` para que pasara una prueba que él había roto; detectado y deshecho (comparar siempre con el parche).
- **26 nov, orquestador (encargos cerrados a `claude-local`, diagnóstico y repaso por Claude):** C1 el chat entiende «Leo, saca la basura» (nombre + imperativo = tarea para esa persona) y «el viernes pizza» (fecha + plato corriente = cena; «el viernes dentista» sigue siendo tarea), `ba79118`. T1 en Tareas los turnos de rutina van en su día con las demás tareas, no al final, `b41d21f`. A1 **agenda intermitente resuelta**: al empezar a enviar, el motor anunciaba la cuenta vieja (0) y la pantalla decía «Cambios sin enviar: Ninguno» con el evento aún en la cola; la prueba preguntaba al servidor antes de tiempo, `c7653ff`. Capturado con un volcado temporal (no confirmado). Cada prueba nueva falla con el código anterior.
- **Pruebas 26 nov:** 635 unitarias; E2E 210/210; con servidor real 26/26 en 6 vueltas seguidas y sin el estado intermedio que causaba el fallo. Chat y Tareas vistos en Chromium (390 px oscuro y claro, 320 y 1280 px). Sin probar en iPhone real.
- **R1 (elegido por el usuario, opción B):** lo atrasado muestra día y hora en rojo (`danger-text`), como Recordatorios; contraste 6,07-7,25 en 9 temas. **Visto y sin tocar en Tareas:** a 320 px «Pendientes» llena su segmento justo.
