# Plan de mejora · 23 nov 2026

Escrito tras rehacer el aspecto, las rutinas, el arrastre y el acceso. Cada punto dice qué gana quien usa la app, cómo se sabe que está hecho y el tamaño: **S** (menos de medio día), **M** (uno o dos días), **L** (más). Los marcados con 🔒 necesitan una decisión del usuario.

## 1. Lo que falta de lo que la app prometía (SPEC.md)

| Requisito | Estado | Qué falta |
| --- | --- | --- |
| REQ-04 Ajustar el menú con chat | No empezado | Proveedor de IA 🔒 (Q-15) y precio 🔒 (Q-17) |
| REQ-17 Cupo del chat | No empezado | Depende de REQ-04 |
| REQ-05 Tiendas (Google Play, App Store, Mac, Windows) | No empezado | Después de la beta; Apple exige cuota anual |
| REQ-18 Beta por enlace | Preparado, sin publicar | Dominio y alojamiento HTTPS 🔒, base de datos de producción, prueba en iPhone real 🔒 |
| REQ-16 Menores | A medias | 14 a 17 años con cuenta: hecho. Falta: menores de 14 sin cuenta, autorización y revisión legal 🔒 |
| REQ-13 Compartir recetas entre hogares o con amistades | No empezado | Fase posterior |
| REQ-15 Hogares de pago | No empezado | Hoy hay un límite de 3 hogares creados por cuenta, sin cobro |
| REQ-23 Plantillas de semana | A medias | Solo viven en el dispositivo: faltan en el servidor |
| REQ-08 Sin conexión | Hecho en simulación | Falta probarlo en iPhone, Android y Windows reales, y cifrar o caducar la copia local (S-10) |
| REQ-11 Agenda | Hecho lo básico | Eventos de un solo día, sin repetición ni avisos |
| REQ-01, 02, 03, 06, 07, 09, 10, 12, 14, 19, 20, 21, 22 | Hechos | Mejoras abajo |

Lo legal que falta antes de que entre gente de fuera: política de privacidad, condiciones, borrado de cuenta, exportación de datos y texto para menores.

## 2. Antes de que la use otra familia (prioridad 1)

| # | Mejora | Hecho cuando | Tamaño |
| --- | --- | --- | --- |
| 1 | **Base de datos de producción.** El servidor se niega a arrancar en producción. PostgreSQL, copias diarias y restauración probada | Se restaura una copia en un servidor vacío y cuadran los datos | L |
| 2 | **Despliegue con HTTPS** y correo real (Resend), con registro de errores sin datos personales | Se instala en un iPhone desde el enlace y llega el código por correo | M 🔒 |
| 3 | **Borrar la cuenta y exportar los datos** desde Ajustes | Un usuario descarga un archivo legible y al borrar no queda nada suyo | M |
| 4 | **Personas sin cuenta** (niños, abuelos): se les asignan tareas y comidas, y más tarde se les da cuenta sin perder su historial | Nora, de 8 años, sale en tareas y menú sin correo | M |
| 5 | **Deshacer al borrar.** Hoy borrar una tarea o un artículo es inmediato | Aparece «Borrado · Deshacer» 6 segundos | S |
| 6 | **Límites de intentos compartidos.** Viven en memoria: se reinician con el servidor y no valen con dos instancias | Se guardan en la base de datos | S |
| 7 | **Sesiones abiertas**: ver dispositivos y cerrar los demás | Cerrar uno lo expulsa en su siguiente petición | S |
| 8 | **Primer uso guiado** en 3 pasos: personas, 5 platos que coméis, primera compra | Un hogar nuevo tiene menú y lista en 3 minutos | M |
| 9 | **Conflictos comprensibles.** El aviso dice «otra persona cambió esto» sin enseñar qué | Se ven las dos versiones y quién hizo cada una | M |
| 10 | **Copia local protegida** si se pierde el móvil (S-10): caducidad o bloqueo con código | La app se bloquea y se borra a distancia al quitar el dispositivo | M |

## 3. Que se use todos los días (prioridad 2)

**Hoy**
- 11. Recordatorios de tareas y turnos con hora, y resumen de la mañana por push. Cada persona elige cuáles. **M**
- 12. Tiempo del día y cambio de paisaje por hora (amanecer, tarde), además de claro y oscuro. **S**
- 13. Elegir qué bloques se ven en Hoy y en qué orden. **M**

**Tareas y rutinas**
- 14. Subtareas y notas («comprar bombillas E27»). **M**
- 15. Foto de «así queda hecho», útil con niños. **M**
- 16. Puntos o racha por persona, opcional y desactivado de serie. **M**
- 17. Vacaciones: pausar rutinas o a una persona entre dos fechas; la rotación se reparte. **M**
- 18. Reparto justo por esfuerzo y no solo por minutos (3 niveles). **S**
- 19. Filtro por persona y por zona de la casa (cocina, baño…). **S**

**Menú y recetas**
- 20. Importar una receta pegando un enlace (datos schema.org) o una foto. **M** (foto con IA 🔒)
- 21. Desayuno, merienda y almuerzo opcionales, además de comida y cena. **M**
- 22. «Tengo en casa»: despensa sencilla que descuenta de la compra y avisa de lo que caduca. **L**
- 23. Sobras: cocinar doble y llevar el resto a otro día de un toque. **S**
- 24. Valorar platos («repetir», «a Leo no le gustó») y que el menú automático lo use. **S**
- 25. Información nutricional aproximada y coste por plato. **L**
- 26. Arrastrar una receta del catálogo a un día del menú. **S**
- 27. Plantillas de semana en el servidor (cierra REQ-23). **M**

**Compra**
- 28. Autocompletar con lo que se compra a menudo y «lo de siempre» de un toque. **S**
- 29. Varias listas (súper, farmacia, ferretería) y pasillos propios por tienda. **M**
- 30. Ver en vivo qué está cogiendo la otra persona en el súper. **M**
- 31. Precio por artículo y total estimado; gasto del mes. **M**
- 32. Dictar por voz («dos kilos de patatas y leche»): el navegador ya lo permite. **S**

**Agenda**
- 33. Eventos que se repiten, de varios días y de todo el día. **M**
- 34. Suscribirse desde Google o Apple Calendar (enlace .ics privado y revocable) e importar un .ics. **M**
- 35. Vista de mes. **M**
- 36. Cumpleaños y fechas de la casa (ITV, seguro, revisión de caldera) con aviso. **S**

**Hogar y personas**
- 37. Foto o avatar y color por persona, en todas las listas. **S**
- 38. Permisos finos: quién puede cambiar el menú, quién la compra. **M**
- 39. Tablón de casa: notas fijadas (wifi, teléfonos, contador de la luz). **S**
- 40. Historial: quién hizo qué, 30 días. **M**
- 41. Gastos compartidos del piso y quién debe a quién. **L**

## 4. Pulido de interfaz

- 42. Buscador global (tareas, recetas, compra, agenda) con Ctrl/⌘ K en escritorio. **M**
- 43. Atajos de teclado en escritorio (N tarea, M menú, / buscar). **S**
- 44. Selector propio de día y hora, en español siempre: el nativo sale en inglés según el sistema. **M**
- 45. Transiciones entre pantallas con View Transitions. **S**
- 46. Estados vacíos con ilustración y acción concreta en cada pantalla. **S**
- 47. Más temas (ciudad, nieve, desierto) y elegir la casa del paisaje. **S** cada uno
- 48. Más platos ilustrados: hoy hay 11 tipos; llegar a 25. **S**
- 49. Tablet en horizontal: menú y receta a la vez. **M**
- 50. Widgets y accesos directos del icono («Añadir a la compra»). **S** los accesos, **L** los widgets nativos

## 5. Calidad, seguridad y rendimiento

- 51. Dividir el código por pantalla: hoy se carga entero (458 KB de JavaScript, 101 KB de CSS sin comprimir). Lighthouse móvil 95 → 100. **S**
- 52. Precargar solo la fuente del tema elegido. **S**
- 53. Auditoría de seguridad nueva de CON-08 (códigos, solicitudes, avisos y push) con el agente `web-security-auditor`. **M**
- 54. Prueba con lector de pantalla real (VoiceOver y TalkBack) y con teclado en iPad. **M**
- 55. E2E de escritorio: arrastre, barra superior, diálogos. Hoy las E2E son de móvil. **S**
- 56. Pruebas en paralelo con dos personas sobre el mismo hogar (edición simultánea). **M**
- 57. Integración continua: pruebas y build en cada cambio. **S** 🔒 (hace falta un repositorio remoto)
- 58. Avisos en tiempo real (SSE) en lugar de preguntar cada 10 segundos. **M**
- 59. Guardar los correos de aviso en una cola con reintentos. **S**
- 60. Reducir la lógica repetida de `HoyScreen` y `HouseholdSection`, las dos pantallas más largas. **S**

## 6. Orden propuesto

1. **Semana 1:** 5, 8, 4, 51, 55, 53. La app se entiende sola y aguanta un fallo humano.
2. **Semana 2:** 1, 2, 3, 6, 7. Beta privada con tu familia.
3. **Semana 3:** 11, 33, 28, 37, 44. Lo que hace volver cada día.
4. **Semana 4:** 20, 26, 23, 24, 27. El menú cuesta menos.
5. Después, según lo que pida la familia: 34, 22, 30, 17, REQ-04.

## 7. Probar en cada sistema sin pagar

| Sistema | Gratis | Cómo | Límite |
| --- | --- | --- | --- |
| **Windows** | Sí | Edge o Chrome › Instalar aplicación. También un paquete `.msix` de prueba con PWABuilder, que hay que firmar o instalar como desarrollador | Para instalar hace falta HTTPS o `localhost` |
| **Android** | Sí | Chrome › Instalar aplicación. También un `.apk` con PWABuilder o Bubblewrap | El `.apk` necesita Java y el SDK de Android: no están en este Mac |
| **Mac** | Sí | Safari › Archivo › Añadir al Dock, o Chrome › Instalar | Ninguno para probar; repartirla fuera pide firma de Apple |
| **iPhone (web)** | Sí | Safari › Compartir › Añadir a pantalla de inicio | Sin HTTPS no hay modo sin conexión ni avisos |
| **iPhone (nativa)** | Sí, en tu iPhone | Xcode 27.2, ya instalado, con tu Apple ID gratuito | Caduca a los 7 días, sin push y solo en tus dispositivos |
| **TestFlight** (iPhone y Mac) | **No** | Exige el Apple Developer Program, 99 USD al año | — |

Lo que bloquea probar en los móviles es una dirección HTTPS. Dos caminos sin coste: un alojamiento gratuito con cuenta tuya (Cloudflare Pages, Netlify o GitHub Pages) solo para la demo, o un certificado local (mkcert) instalado en tu móvil, sin publicar nada.
