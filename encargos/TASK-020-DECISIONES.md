# Decisiones del usuario · 23 nov 2026 (TASK-020 a TASK-024)

## Método
claude-local implementa por encargos de 1-3 archivos; el agente principal decide contratos, seguridad y dirección visual, y revisa con pruebas y capturas. Acciones de ahorro: sin repasos automáticos en esta tanda.

## TASK-020 · UX
- Hoy enseña comida, cena y un avance de mañana. Tareas muestra el día. Compra explica los cambios.
- Se editan las tareas. Un menor solo marca como hecho («principalmente adultos modifican»).
- Hojas en escritorio: diálogo centrado. En móvil siguen subiendo desde abajo.
- Añadir en móvil: probar una barra de añadir rápido sobre las pestañas (Intro añade, «Detalles» abre la hoja). En Menú, «Proponer semana». Si no convence, se revisa.
- Volver desde una receta va al origen (Menú, Hoy o Recetas).
- Foco de los campos: un solo anillo que sigue la curva (las esquinas se veían oscuras).

## TASK-021 · Rutinas
- Campo «Repetir» al crear o editar una tarea; con repetición pasa a ser rutina.
- Muy personalizable: cada día / días de la semana / cada X semanas / mensual; hora común, distinta por día o sin hora.
- Turnos a elegir: persona fija, rotatoria o una persona por día.
- Editar o borrar pregunta «solo este turno» o «este y los siguientes»; lo pasado no cambia.

## TASK-022 · Hogar y acceso
- Registro → inicio de sesión → crear hogar o unirse → entrar. Quien lo crea es admin.
- @usuario único (sin distinguir mayúsculas), se elige al registrarse, se cambia cada 30 días y el antiguo queda reservado.
- Enlace: secreto, un uso, 7 días; entra directo con el permiso que fijó el admin; pregunta solo el parentesco; avisa al admin.
- Código: 12 caracteres aleatorios, temporal (48 h), un solo uso; crea una SOLICITUD que el admin acepta. Pregunta parentesco y propone adulto o menor; el admin confirma. Nadie se hace admin por su cuenta. Límite de intentos por cuenta e IP; error idéntico si no existe, ha caducado o ya se usó.
- Avisos al admin: app + correo + push.
- Menores: 14 años o más, declarado; por debajo no. Antes de publicar, revisión legal (REQ-16).
- Varios hogares: pregunta al abrir la app o iniciar sesión (no al recargar); se puede desactivar en Ajustes. Con uno entra directo.
- Se prueba con el servidor real en local, con un comando.

## TASK-023 · Paleta
Nueva, con 3 propuestas de la skill color-system. «No sé, quiero que se vea bien». Se mantiene un color por área.

## TASK-024 · Drag & drop
Escritorio: Menú, Tareas, Compra, Recetas y agenda, siempre con alternativa por teclado. Móvil: se prueba; si se ve mal, «Mover a…» en el menú de la fila.

## Segunda parte (23 nov, «haz todo y no pares»)
- Aspecto: nueve temas a elegir por persona (Postal, Mosaico y Revista; ver prototype/docs/bocetos/2026-11-23-estilos/v2.html), guardados en la cuenta. Propuesta del agente, adoptada al pedir el usuario que se hiciera todo sin parar.
- Borde de las comidas: un color por receta, compartido por el hogar; sin elegir, lo pone el tema. Igual que lo anterior, propuesta adoptada.

## Tercera parte (23 nov, mensaje durante el trabajo)
1. El paisaje en pantallas grandes se ve ampliado y cortado: se dibuja al ancho real, sin escalar.
2. Añadir en móvil: nada de texto suelto en la cabecera (barra de añadir rápido).
3. Hoy › semana: comidas y cenas, no solo cenas.
4. Ajustes en subpáginas, no todo seguido.
5. La navegación tiene que distinguirse del contenido: opaca, anclada y con su propio color.
6. «Proponer» y «Plantillas»: botones de verdad, no texto en la cabecera.
Al terminar: plan de mejora completo y priorizado, lista de lo que falta en la app y qué plataformas se pueden probar gratis (Windows, Android, Mac, iPhone/TestFlight).
