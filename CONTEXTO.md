# Contexto del proyecto · Organizador del hogar

Foto del 25-11-2026, rama `feat/task-001-prototipo`, commit `5f0e6a5` (455 commits, sin remoto; árbol limpio salvo este archivo). Compara lo que el proyecto **debería contener** (`SPEC.md`, `ARCHITECTURE.md`, `RELEASE.md`, `project.json`) con lo que **contiene** hoy.

Origen de cada dato: **[C]** comprobado el 25-11 en código o ejecución (en el apartado 3, algunos **[C]** son del 24-11 y no se han repetido) · **[D]** según la documentación, sin repetir · **[P]** pendiente.

## 1. Qué es

Aplicación para preparar la semana de una casa: tareas y turnos, agenda con privacidad por persona, menú, recetas y compra. Sirve para una persona sola o para un hogar con roles. Funciona sin conexión y sincroniza al recuperarla.

- **Mercado y entrega:** España; beta privada como PWA instalable por enlace HTTPS (iPhone, Android, Mac, Windows), sin pagar la cuota de Apple. Tiendas y apps nativas, después.
- **Negocio previsto:** plan gratuito con un hogar propio; mensualidad para más hogares; IA con cupo. Precio sin fijar.

## 2. Qué hay en la carpeta

| Ruta | Contenido |
| --- | --- |
| `proyecto/` | Repositorio git. Todo lo demás de esta tabla sin `../` está dentro |
| `prototype/` | App: Vite 8, React 19, TypeScript, IndexedDB (`idb`), PWA. Lógica en `src/core`, pantallas en `src/screens`, estado en `src/state`, componentes en `src/ui`, temas en `src/themes` |
| `server/` | API: Fastify 5, PGlite, AJV, `jose`. Acceso, hogares, personas, sincronización, fotos, calendario; 7 migraciones |
| `contracts/` | 23 esquemas JSON Schema, ejemplos válidos e inválidos y tipos TypeScript generados |
| `encargos/` | Encargos para el modelo local, cola y registros |
| `reviews/` | Informes: plataformas, privacidad, stack, sincronización, cliente, IA local, plan de mejora y estudio de mejoras (24-11) |
| `scripts/` | `casa.sh` (app + servidor), `ui.sh`, `motor.sh`, `claude-local*.sh` |
| `../paquete-claude-code/` | Paquete de definición original. `ARCHITECTURE`, `CONTRACTS`, `SPEC`, `HANDOFF` y `project.json` ya difieren de los de `proyecto/`: usar los de `proyecto/` |
| `../color-system/` | Skill genérica de color, no forma parte de la app |
| `../instrucciones-claude.md` | Forma de trabajo con Claude |

## 3. Debería contener / contiene

### Producto

| Requisito | Debería | Contiene | Falta |
| --- | --- | --- | --- |
| REQ-01 Tareas | Crear, completar y conservar | Hecho, con edición y arrastre [D] | — |
| REQ-02 Menú manual | Comidas con huecos, mover | Hecho, con postre, sobras, fuera y comensales [D] | El servidor valida con `meal-entity.json`; `meal.json` (franja numérica) es un resto que no coincide con el cliente [C] |
| REQ-03 Compra | Calcular desde el menú y conservar lo manual | Hecho [D] | — |
| REQ-04 Chat de menú | Borrador con cambios por partes | Sección Chat (ver REQ-24), sin proveedor: «Proponer el menú» abre el menú automático local [C] | IA real: proveedor (Q-15), precio y cupo (Q-17) |
| REQ-05 Tiendas | Apps nativas | Nada | Fase posterior |
| REQ-06 Hogar y roles | Crear, invitar, roles | Hecho: enlace, código con aprobación, @usuario, avisos [D] | — |
| REQ-07 Recetas | Campos, fotos, versiones | Hecho, hasta 20 revisiones [D] | Las comidas de hoy ya cocinadas toman la versión nueva |
| REQ-08 Sin conexión | Editar todo y sincronizar una vez | Hecho en simulación; pantalla de bloqueo a los 30 días [C] | Dispositivos reales; proteger la copia local (S-10) |
| REQ-09 Sugerencias | Proponer, aceptar, responder | Hecho para personas [D] | Las generadas por IA |
| REQ-10 Rutinas | Rotación, saltos, relevos | Hecho [D] | — |
| REQ-11 Agenda y audiencia | Privacidad por elemento | Lo básico [D] y enlace de calendario para Google y Apple (CON-09) [C en código] | Suscripción real (necesita HTTPS); eventos repetidos, de varios días y avisos |
| REQ-12 Alérgenos y variedad | Excluir, avisar, permitir excepción | Hecho [D] | — |
| REQ-13 Compartir recetas | Entre hogares y amistades | Nada | Fase posterior |
| REQ-14 Plan de limpieza | Propuesta local explicada | Hecho [D] | — |
| REQ-15 Hogares de pago | Suscripción | Límite de 3 hogares por cuenta, sin cobro [D] | Fase posterior |
| REQ-16 Menores | Cuenta propia autorizada | Rol `minor`; cuentas de 14 a 17 [D] | Menores de 14, autorización y asesoría legal |
| REQ-17 Cupo de IA | Contador semanal | Solo `quota.json` [C] | Depende de REQ-04 |
| REQ-18 Beta por enlace | Instalable en 4 sistemas | Paquete y guía listos [D] | HTTPS, publicar y probar |
| REQ-19 a 22 | Menú automático, súper, cocina, reparto | Hechos [D] | — |
| REQ-23 Plantillas | Guardar y aplicar semanas | Solo en el dispositivo [D] | Guardarlas en el servidor |
| REQ-24 Pedir con palabras | Proponer y confirmar, solo cosas de la casa | Chat local con `core/interpret`; menores sin chat [C] | Filtro por lista, no exhaustivo; la conversación se pierde al recargar; AC-24 pide que un menor pueda añadir a la compra y hoy no tiene chat |

Navegación: Hoy, Tareas, **Chat** (centro), Menú (con Recetas dentro) y Compra; barra móvil sin letras, barra lateral en escritorio. Aspecto: dirección «Aire», base neutra con nueve acentos, claro y oscuro; paisaje solo en Hoy [D].

### Técnica y salida a producción

| Área | Debería | Contiene | Falta |
| --- | --- | --- | --- |
| Base de datos | PostgreSQL con copias y restauración | PGlite local [C] | Base de producción: el servidor se niega a arrancar con `NODE_ENV=production` [C] |
| Acceso | Propio: correo y contraseña, código, Google, Apple | Rutas hechas [C] | El botón de Google está desactivado en el código (`googleEnabled: false` en `state/authHttp.ts`): no basta con `GOOGLE_CLIENT_ID` [C]. Cuota de Apple y correo real (Resend) |
| Sincronización | Operaciones idempotentes, permisos en servidor | Push, pull, conflictos, retirada de acceso [D] | Mostrar qué cambió en un conflicto; tiempo real |
| Fotos | Privadas, sin ubicación, con límite | Hecho, solo JPEG y con cupos [D] | — |
| Seguridad | Auditoría antes de publicar | Auditoría R-0001 y correcciones [D] | Auditar CON-08 y CON-09; límites de intentos fuera de memoria |
| Legal | Privacidad, condiciones, borrado y exportación | Revisión documental | Todo lo aplicable a usuarios reales |
| Integración continua | Pruebas en cada cambio | Pruebas solo en local | Repositorio remoto |
| Accesibilidad | Lector de pantalla y teclado | E2E de teclado; Lighthouse 95/100/100/100 móvil [D] | VoiceOver y TalkBack reales |

### Documentación

Debería haber una única versión al día. Contiene desajustes [C]:

- `PROJECT.md` y `VALIDATION.md` dicen que no existe aplicación; `HANDOFF.md` empieza igual y luego registra su avance.
- `project.json` acaba en TASK-013, pero hay encargos hasta TASK-026 [C]. Le faltan CON-06 a 09 y marca `planned` tareas con trabajo hecho (007, 011, 012, 013).
- `project.json` mantiene abiertas Q-08, Q-09 y Q-16, ya decididas, y DEC-06 como pendiente, cuya parte de identidad está decidida.
- La IA tiene dos versiones: local (`ARCHITECTURE.md`, 12-11) y en el servidor con proveedor por decidir (18-11). Vale la segunda, por ser posterior.
- `project.json` cita rutas inexistentes (`client/`, `integration/`, `release/`) y ocho informes de `reviews/` que no existen: `routines`, `local-planner`, `meal-planning`, `launch-privacy`, `account-service`, `account-client`, `ampliaciones`, `integrated`.
- `README.md` solo lista TASK-001 a 003; `HANDOFF.md` tiene mezclado el texto del 19-11; `CONTRACTS.md` da CON-09 «en implementación» y ya tiene servidor, pruebas y pantalla.

## 4. Verificación

| Prueba | Resultado |
| --- | --- |
| App, unitarias | 622/622 [C] |
| App, tipos, lint y compilación | Sin errores; lint con avisos [C] |
| Servidor, pruebas y tipos | 303/303; tipos sin errores [C] |
| Contratos | 45/45 [C] |
| E2E simuladas | 208/208, Chromium y WebKit [C] |
| E2E con servidor | 25 de 26 [C]: en WebKit, `agenda.spec.ts:35`, el servidor no devuelve a Bruno el evento recién creado. Intermitente, sin causa. Repetida sola 3 veces por navegador: no reaparece ese fallo, pero la tercera vuelta de los dos falla antes, en una comprobación de visibilidad (sin analizar; las vueltas comparten servidor y título) |
| iPhone, VoiceOver, teclado real, push, HTTPS | Sin probar [P] |

## 5. Trabajo en curso: TASK-026 (rediseño) y marca

- **Confirmado el 25-11:** Menú y Recetas en grande, Ajustes › Acerca de, barra sin letras, chat como sección. Detalle al final de `HANDOFF.md`.
- **Ahora:** elegir el **nombre**; después, el logo. Los nombres deben estar libres en .com, .es, .app, App Store y Google Play. Descartadas por el usuario las dos primeras rondas, Hogaza incluida. Última ronda (25-11), sin respuesta: **Hogamos** (recomendado), Convivario, Hoylisto, Nofalta, Aquientoca, Hogelia. Marcas (OEPM, EUIPO) y redes, sin comprobar; nada reservado.
- **Después del nombre:** logo (bocetos «mesa», «ventana» y «h y puerta», sin casas con tejado). El icono de la app y el de Hoy (cuatro cuadros) son provisionales.
- **Encargos sin ejecutar:** E4 (popups) y E5 (nombres tapados), sin registro de ejecución [C]; revisar si siguen vigentes. N6 (escritorio) no tiene archivo; parece cubierto por G1 a G3, sin confirmar.
- **`stash@{0}`:** copia de E6, ya confirmado; borrarla es decisión del usuario. El motor sigue pausado (`encargos/PARAR`).

## 6. Decisiones que faltan (del usuario)

1. Nombre de la app y, después, logo.
2. Proveedor de IA (Q-15), precio y cupo (Q-17).
3. Dominio y alojamiento HTTPS (admite Node), y prueba en iPhone real.
4. Asesoría legal para menores (Q-08).
5. Si un menor debe poder apuntar compra desde el chat (AC-24). Lo de sus tareas está resuelto: solo las marca.
6. Sistemas mínimos (Q-06), historial visible (Q-03) y orden de las fases (Q-12).

## 7. Hoja de ruta propuesta (24-11, puesta al día el 25-11, pendiente de aprobar)

Tamaño: S menos de medio día, M uno o dos días, L más. 🔒 necesita decisión del usuario.

| P | Elemento | Existe hoy | Terminado cuando | Tamaño · depende de |
| --- | --- | --- | --- | --- |
| Hecho | Cerrar E6 | 180/180 y `nueva-tarea` capturable | — | S |
| Hecho | Tipos del servidor | Sin errores [C] | — | S |
| Hecho | Lanzador `ui.sh` | Vigila también servidor y contratos [D] | — | S |
| P0 | Nombre y logo | Ronda de nombres abierta | Nombre elegido y aplicado | M 🔒 |
| P0 | E2E de agenda con servidor | Hecho 26-11 (`c7653ff`): 26 de 26 en 6 vueltas | Causa encontrada y 26 de 26 en varias vueltas | S |
| P0 | Copia local (S-10) | Sin cifrar; se oculta a los 30 días | Decisión tomada y probada | M 🔒 |
| P1 | Base de producción, copias y restauración | PGlite; el servidor no arranca en producción | Se restaura una copia en un servidor vacío | L 🔒 |
| P1 | HTTPS, dominio y alojamiento | Paquete y guía | Se instala desde el enlace en un iPhone | M 🔒, base |
| P1 | Correo real | Adaptador de Resend | Llega un código fuera de local | S 🔒, dominio |
| P1 | Borrar cuenta y exportar datos | Nada en servidor ni app [C] | Archivo legible y borrado comprobado | M |
| P1 | Privacidad, condiciones y menores | Revisión documental | Textos publicados y validados por asesoría | M 🔒 |
| P1 | Auditoría de CON-08, CON-09 y límites compartidos | Límites en memoria | Sin hallazgos altos; límites sobreviven a reinicios | M |
| P1 | iPhone, Android, Mac, Windows, push | Solo simulación | Guion de `reviews/platforms.md` con resultados | M 🔒, HTTPS |
| P1 | Conflictos comprensibles | «El mío / el otro» en Ajustes | Se ven las dos versiones | M |
| P1 | Revisión UI de los flujos de la beta | Navegación y chat dados por buenos | Pantallas aprobadas en el apartado 9 | L |
| P2 | Agenda: repetición, varios días, recordatorios | Un día, una hora | AC nuevo acordado | L |
| P2 | Plantillas en servidor (REQ-23) | `localStorage` | Se ven en dos dispositivos | M, contrato |
| P2 | Comidas cocinadas fijan su receta | No existe la marca | La comida de hoy conserva versión | S, contrato |
| P2 | Personas sin cuenta y autorización de menores | Cuentas con rol menor | AC-16 | L 🔒 legal |
| P2 | Chat de menú y cupo (REQ-04, 17) | Chat local sin proveedor | AC-04 y AC-17 | L 🔒 Q-15, Q-17 |
| P2 | Acceso con Google | Servidor hecho, botón apagado | Entrada real con nonce | M 🔒 |
| P2 | Deshacer al borrar, tiempo real, sesiones abiertas | Parcial o nada | Ver `reviews/plan-mejora-2026-11-23.md` | S a M |
| P2 | Integración continua | Pruebas en local | Pruebas en cada cambio | S 🔒 remoto |
| P3 | Tiendas, Apple, suscripción, compartir recetas | Nada | Fase posterior | L 🔒 |

**Camino crítico a la beta:** nombre 🔒 → alojamiento y dominio 🔒 → base de producción → HTTPS y correo → borrado, exportación y textos → auditoría CON-08 y CON-09 → dispositivos reales → invitados. Sin menores ni IA puede salir una beta solo para adultos (propuesta 🔒).

## 8. Navegación y chat

Elegido por el usuario: iconos de Solar (cuadros, lista, carro, libreta), Phosphor (cubiertos) y Fluent (chat), licencias en `ui/Icon/LICENCIAS.md`; chat a pantalla completa en móvil y página propia en grande. Rechazó: nombres bajo los iconos, el + en el centro, los iconos de casa y el panel lateral del chat. El chat solo trata cosas de la casa (`SPEC.md`, Decisiones de IA).

## 9. Pantallas: estado de revisión

Pendientes salvo que se indique. Navegación global y Chat, dados por buenos el 25-11 («El resto bien» y «Sí, pasa a la marca»).

| Bloque | Pantallas y flujos |
| --- | --- |
| Navegación global | Barra móvil con Chat en el centro, barra lateral, Chat, botón del hogar, aviso de versión |
| Hoy | Hoy, Semana, menú de la semana, avisos, turno |
| Tareas | Pendientes, rutinas, reparto, nueva/editar tarea, repetición, turno, intercambio, plan de limpieza |
| Menú | Semana, comida, proponer semana, plantillas (lista y aplicar), sugerencias |
| Compra | Lista, modo súper, compra prevista, nuevo/editar artículo |
| Recetas | Catálogo, detalle, editor, modo cocina, versión pasada |
| Agenda | Evento y «Quién lo ve» |
| Hogar | Crear, unirse, solicitud en espera, elegir hogar, miembros, invitaciones, roles |
| Cuenta | Acceso, registro, código, olvido, restablecer, completar cuenta, @usuario |
| Ajustes | Apariencia, cuenta, hogar, comensales, datos, acerca de |
| Estados | Sin conexión, conflicto, copia caducada, acceso retirado, vacío, error |

Hallazgos: frases que el chat entiende mal («Leo, saca la basura»); `danger` sobre `fill` en Océano oscuro, 4,38 [D].

## 10. Cómo trabajar aquí

- **Arranque:** `npm --prefix prototype run dev` (demo) o `scripts/casa.sh` (con servidor, http://localhost:5174).
- **Pruebas:** `npm --prefix prototype run check`, `npm --prefix prototype run e2e`, `npm --prefix prototype run e2e:servidor`, `npm --prefix server test`, `npm --prefix contracts test`.
- **Capturas:** `npm --prefix prototype run capturas -- <vista>`.
- **Leer por orden:** `CLAUDE.md`, este archivo, el último apartado de `HANDOFF.md`, `SPEC.md`, `CONTRACTS.md` y, para interfaz, `prototype/docs/PATRONES-UI.md` y `encargos/REGLAS-UI.md`.
- **Reglas fijas:** el servidor decide el acceso; `src/core` no importa React; cada cambio local se guarda junto a su operación; datos ficticios; commits pequeños en rama y sin push.
