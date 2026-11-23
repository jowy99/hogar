# TASK-026 (V4) · Popups de plantillas y de proponer menú

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vista(s) de captura: plantillas, proponer. Archivos: `prototype/src/screens/TemplateSheet.tsx`, `prototype/src/screens/AutoMenuSheet.tsx`, `prototype/src/screens/TemplateSheet.css` (nuevo).

Son listas grises sin jerarquía. Plantillas: cada plantilla, una tarjeta con su nombre en negrita, «N comidas» en `--muted`, una fila con hasta 5 `<Plate>` de 40 px de sus platos y un botón «Aplicar»; borrar en un botón de icono. Arriba, una tarjeta destacada para guardar la semana actual. Sin plantillas: estado vacío con un `<Plate kind="otro">` de 96 px, una frase y el botón de guardar. Proponer: cada día, una fila con el día a la izquierda (56 px), el `<Plate>` de 44 px, el plato en negrita y el motivo en `--muted`; cambiar u omitir como botones de 44 px. No cambies la lógica ni los textos de los botones.
