# Estudio de mejoras · 24 nov 2026

Complementa `plan-mejora-2026-11-23.md` (P-n = su punto n) y `CONTEXTO.md`. Nada de esto está aprobado salvo lo marcado ✔. Origen: **V** visto en capturas de hoy, **C** comprobado en código o cálculo, **W** búsqueda en internet.

## 1. Repaso de lógica, espaciado y color

Capturas: 16 vistas en 7 combinaciones (móvil, 320, tableta, portátil y 1920 px; seis temas; claro y oscuro). Miradas una a una unas 30 (móvil, 320 y portátil); el resto, por avisos automáticos. Skills: `frontend-director` (`visual-audit`, `originality`, §8), `ui-spacing`, `color-system`, `modern-web-guidance`.

### Lógica y sentido
| # | Pantalla | Qué pasa | Propuesta |
| --- | --- | --- | --- |
| L1 | Semana | El día marcado es hoy (martes) y la primera tarjeta es el lunes **V** | Abrir en el día marcado |
| L2 | Proponer semana | Sin propuesta: seis filas con la misma frase y «Cerrar» como acción principal **V** | Una sola explicación y «Permitir repetir platos» como acción principal |
| L3 | Compra | Letras («P», «D») donde Hoy usa el dibujo del producto **V** | El mismo dibujo en las dos |
| L4 | Menú | «Hoy, Martes 24» con mayúscula **V** | «Hoy, martes 24» |
| L5 | Menú | Los avisos de repetición se repiten en cada comida y tapan los de alergia **V** | Alergia visible; repetición, un resumen por semana |
| L6 | Ajustes | Icono de nube tachada con el estado «Al día» **V** | Icono según el estado real |
| L7 | Acceso (demo) | Ofrece Google; con servidor real está apagado en el código **V C** | Ocultarlo hasta que funcione |
| L8 | Fecha y hora | Formato inglés en la captura (depende del sistema) **V** | Selector propio en español (P-44) |

### Espaciado y composición
| # | Dónde | Qué pasa |
| --- | --- | --- |
| E1 | Todas las hojas | El botón de guardar, el primer campo y el resto tienen tres márgenes distintos **V** (parte en E4) |
| E2 | Tareas, 320 px, mosaico | «Reparto» se sale del selector **V** |
| E3 | Recetas | Filtros cortados a la derecha **V** (E2B) |
| E4 | Receta en portátil | Imagen pegada a los ingredientes, sin aire **V** (E3) |
| E5 | Editar receta | Cantidad y unidad por debajo de 44 px; último color suelto en su fila **V** |
| E6 | Compra móvil | Hueco mayor entre el aviso del menú y la lista que entre el resto de bloques **V** |
| E7 | Menú en portátil | Texto muy pequeño y «+ Comida» casi invisible **V** |
| E8 | Postal | El paisaje ocupa el primer tercio en todas las pantallas, también donde no aporta **V** |
| E9 | Escritorio | La barra sigue con el material antiguo (N6) **V** |

### Color
804 pares (9 temas, claro y oscuro) **C**: falla uno, `--danger` sobre `--fill` en Océano oscuro (4,38). Visto: en Mosaico oscuro las tarjetas claras saturadas rompen la jerarquía (todo brilla igual que lo importante) y en Compra una sola losa verde ocupa media pantalla. Propuesta a decidir: en oscuro, tarjeta oscura con el color del área en detalles, o bajar su claridad.

### Contra lo genérico
Lo propio y que conviene llevar más lejos: platos ilustrados, paisajes con casa y titulares que hablan («Hoy se cena tortilla de patatas»). Lo intercambiable: Ajustes, formularios y hojas, que podrían ser de cualquier app. Propuesta: titulares con contenido real también en Tareas y Compra, y hojas con un elemento del tema.

## 2. Funcionalidades que se piden en apps parecidas

Fuentes: comparativas y fichas de tiendas, varias de la competencia; no hay encuesta fiable ni hilos de usuarios. Orientan, no demuestran.

| Demanda **W** | ¿La tenemos? | Encaje |
| --- | --- | --- |
| Sincronización fiable entre móviles ([comparativa](https://getsense.ai/blog/posts/best-family-calendar-apps-2026)) | Cada 10 s, sin tiempo real | Alto: P-58 y conflictos claros P-9 |
| Sin anuncios ni muro de pago en lo básico (quejas de [Cozi](https://concairge.ai/blog/cozi-alternatives-2026/)) | Sí | Principio de producto |
| Calendario de Google y Apple | ✔ En marcha (CON-09) | Alto |
| Importar recetas de una web y juntar ingredientes ([Plan to Eat](https://healthline.com/nutrition/best-meal-planning-apps), [Paprika](https://en.wikipedia.org/wiki/Paprika_(app))) | Juntar, sí; importar, no | Alto: P-20 |
| Despensa ([Fortune](https://fortune.com/article/best-meal-planning-apps)) | Solo «revisar si queda» | Medio: P-22, versión sencilla |
| Lista compartida en vivo | Sincroniza, no en vivo | Alto: P-30 |
| Ausencias: si alguien no está, que no le toque (queja de [Sweepy](https://www.commonsensemedia.org/app-reviews/sweepy-home-cleaning-schedule)) | Relevos, pero no ausencias | Alto: P-17 |
| Esfuerzo además de minutos; días de poca energía (Sweepy) | Solo minutos | Medio: P-18 |
| «Hace cuántos días que no se hace» ([Tody](https://www.tomsguide.com/home/7-cleaning-apps-to-help-you-maintain-a-tidy-home)) | No | Alto y pequeño |
| Tareas urgentes y widgets ([reseñas de Tody](https://appshunter.io/ios/app/595339588/reviews)) | No | Urgente, sí; widgets, con app nativa |
| Que no obligue a meter muchos datos ([estudio de Cardiff](https://pats.cs.cf.ac.uk/!archive_desc?p=1025)) | A medias | Alto: alta rápida, «lo de siempre» P-28 |
| Que no cargue a una sola persona con repartir ([MIT Technology Review](https://www.technologyreview.com/2022/05/10/1051954/chore-apps/amp/)) | Reparto propuesto | Alto: mostrar también quién planifica, sin reproches |
| Comentarios en cada evento (elogio a TimeTree) | No | Medio |
| Puntos y premios para niños (Sweepy) | No | Bajo hasta tener menores |

## 3. Lo que propongo, en orden

1. **Que no chirríe nada:** L1 a L6, E1 a E7 y el par de color.
2. **Calendario:** suscripción en Google y Apple ✔, después Google directo con un calendario propio de la app.
3. **Agenda completa:** repetir, varios días, todo el día, recordatorios.
4. **Personalización** (todo es importante para el usuario): tema por persona ya existe; después bloques de Hoy, orden de pestañas, color e icono por persona, tamaño de texto y densidad.
5. **Cada día más fácil:** deshacer, «lo de siempre», hace cuántos días, ausencias, importar receta.
6. **Confianza:** conflictos visibles, tiempo real, exportar y borrar.
7. **Publicación**, al final, como ha pedido el usuario.

## 4. Calendario: límites comprobados en fuentes

- Suscripción por URL en Google: solo lectura; usuarios describen cambios que tardan [alrededor de un día](https://support.google.com/calendar/thread/131946190/webcal-calendar-is-not-updated-by-google?hl=en-gb). Google no publica un plazo en lo consultado. No sirve para lo urgente.
- iPhone admite [suscribirse a una URL .ics](https://support.apple.com/es-es/guide/iphone/iph3d1110d4/ios); la página no dice cada cuánto se actualiza.
- Google directo: el permiso [`calendar.app.created`](https://developers.google.com/workspace/calendar/api/auth) permite crear calendarios secundarios y sus eventos. No hemos comprobado su clasificación. Sin verificar, los permisos sensibles tienen [un tope de 100 personas](https://support.google.com/cloud/answer/15549945?hl=en) y en modo prueba el acceso caduca a los 7 días.
- Apple en dos sentidos exigiría guardar contraseñas de app de iCloud: descartado.

## 5. Preguntas para el usuario

1. Mosaico en oscuro: ¿tarjetas oscuras con detalle de color (recomendado) o claras como ahora?
2. Postal: ¿paisaje grande solo en Hoy y una franja en el resto (recomendado)?
3. ¿«Hace cuántos días», ausencias e importar receta entran antes de la beta (recomendado)?
4. Canarias tiene otra hora: ¿zona horaria por hogar ahora o después (recomendado: después; hoy es `Europe/Madrid`)?
5. Personalización: ¿orden propuesto correcto?
6. Apps de referencia concretas, dos o tres.
