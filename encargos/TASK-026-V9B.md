# TASK-026 (V9B) · Contraste y espaciados: menu plantillas proponer compra
FILES: prototype/src/screens/*.css prototype/src/ui/*/*.css
E2E: responsive|teclado
COMMIT: fix(ui): contraste y espaciados en menu, plantillas, proponer, compra
PATCH: 
PRE: menu plantillas proponer compra

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: menu plantillas proponer compra. Archivos: solo los de FILES.

Los avisos ya están medidos en `encargos/logs/avisos-V9B.txt` (vista, tamaño, tema). Corrige cada CONTRASTE, DESBORDE, PEGADOS, HUECO y TÁCTIL que sea real, en el token o componente compartido antes que en la pantalla. Busca también colores fijos (`#hex`, `rgb(`, `white`) en los CSS de esas pantallas y cámbialos por variables, salvo dibujos, velos y sombras. Solo archivos CSS. No toques `src/themes`. Mira después como máximo 4 capturas. Cabeceras alineadas con el contenido de su tarjeta y los mismos márgenes laterales en toda la pantalla.
