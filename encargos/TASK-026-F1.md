# TASK-026 (F1) · Arreglar la base de los popups
FILES: prototype/src/ui/Sheet/Sheet.tsx prototype/src/ui/Sheet/Sheet.css
E2E: modo cocina|persistencia sin red|editar una tarea|plan de limpieza
COMMIT: fix(popups): las filas de formulario ya no congelan la página ni ocultan campos
PATCH: 
PRE: 

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: nueva-tarea, editar-receta. Archivos: solo los de FILES.

Regresiones del cambio anterior (comprobadas). Conserva el aspecto nuevo y arregla:
1. **La página se congela** (modo cocina, fotos). Borrando todas las reglas `.frow` de `Sheet.css` deja de pasar; `.sheet`, `.sheet-h`, `.sh-close`, pie y `.group` no tienen la culpa. Sospechoso principal: `.frow > :nth-child(2){width:100%;…display:flex}` aplicado a cualquier control. El diseño anterior de `.frow` está en `encargos/ref/Sheet.antes.css`. Reescribe las `.frow` de forma sencilla: etiqueta de 14 px arriba y, debajo, el borde y la altura de 52 px en el propio `input`, `select` o `textarea` (selectores explícitos), sin `:nth-child`. Las casillas y los `Stepper` siguen en línea con su etiqueta y sin caja.
2. **`FormRow` con `hiddenLabel` oculta el campo entero** porque la clase global `.vh` está en la fila. Vuelve a `<label className="frow"><span className={hiddenLabel ? 'vh' : undefined}>…` y borra las reglas `.frow.vh`.
3. El `confirm.hidden` del botón debe ser `<span className="vh">` con espacio delante (nombre accesible «Guardar tarea», visible «Guardar»). Borra `.has-hidden` y `.hidden`.
4. Falta `tabIndex={0}` en los dos botones de la hoja.
5. El botón de confirmar debe medir 52 px, con margen de 16 px a los lados y radio; no pegado a los bordes.
