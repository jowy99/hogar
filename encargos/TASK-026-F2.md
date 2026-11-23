# TASK-026 (F2) · Proponer semana: casillas en lugar de botones repetidos
FILES: prototype/src/screens/AutoMenuSheet.tsx prototype/src/screens/TemplateSheet.css
E2E: menú automático|comidas completas|Menú: mover
COMMIT: fix(menú): proponer semana vuelve a elegir platos con casilla
PATCH: 
PRE: 

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: proponer. Archivos: solo los de FILES.

La E2E «menú automático» falla: hay seis botones cuyo nombre empieza por «Añadir » y solo puede haber uno, el de confirmar la hoja. Cada fila llevaba una casilla (mira `encargos/ref/AutoMenuSheet.antes.tsx`). Conserva las filas nuevas (día, plato, nombre, razón), pero cambia el botón «Añadir»/am-btn de cada fila por la casilla de antes, `CheckCircle`, con su mismo `label` accesible y su mismo comportamiento. Debe seguir habiendo botones cuyo nombre contenga «comida» o «cena» como antes. Nada de títulos de día repetidos («Viernes 13Viernes 13»).
