# TASK-026 (V9) · Claro y oscuro en todas las vistas

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vista(s) de captura: login, hoy, semana, tareas, nueva-tarea, menu, plantillas, compra, recetas, receta, ajustes. Archivos: CSS de `prototype/src/screens` y `prototype/src/ui` donde haya avisos.

Para cada vista ejecuta `movil` con `costa oscuro`, `citrico oscuro`, `oliva oscuro` y `lavanda claro`; anota los avisos CONTRASTE. Busca también colores fijos: `grep -rnE '#[0-9a-fA-F]{3,6}|rgb\(|white|black' prototype/src/screens prototype/src/ui --include=*.css`. Sustituye por variables los que no sean dibujos (platos, productos, paisaje) ni sombras. Mira 6 imágenes oscuras como mínimo y corrige lo que se vea fuera de lugar. No toques `src/themes/temas.css`.
