# TASK-026 (V9B) · Contraste y espaciados: menu plantillas proponer compra
FILES: prototype/src/screens/*.css prototype/src/ui/*/*.css
E2E: responsive|teclado
COMMIT: fix(ui): contraste y espaciados en menu, plantillas, proponer, compra
PATCH: 
PRE: menu plantillas proponer compra

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: menu plantillas proponer compra. Archivos: solo los de FILES.

Los avisos ya están medidos en `encargos/logs/avisos-V9B.txt` (vista, tamaño, tema). Corrige cada CONTRASTE, DESBORDE, PEGADOS, HUECO y TÁCTIL que sea real, en el token o componente compartido antes que en la pantalla. Busca también colores fijos (`#hex`, `rgb(`, `white`) en los CSS de esas pantallas y cámbialos por variables, salvo dibujos, velos y sombras. Solo archivos CSS. No toques `src/themes`. Mira después como máximo 4 capturas. Cabeceras alineadas con el contenido de su tarjeta y los mismos márgenes laterales en toda la pantalla.

## Pista (léela antes de tocar nada)
- **No son fallos, ignóralos:** `div.ios-top` con `header.large` (diseño), y avisos de popups cerrados (`Título Día…` con `Quién lo ve`).
- Separaciones entre hermanos: pon UN margen en uno de los dos, no en ambos. Nada de `!important`, `#hex`, reglas por tema ni `content-visibility`.
- Con los avisos reales corregidos, ESTADO: HECHO es lo correcto aunque queden los ignorados.

## Fallos reales vistos en pantalla (solo estos; no busques más)
- Compra móvil: la lista «Por comprar» y su cabecera están 12 px más metidas que las tarjetas de arriba: mismo margen lateral (`--gutter`) que el resumen y el aviso.
- Proponer semana: cada fila es un bloque suelto con esquinas rectas y huecos: una sola tarjeta con separadores `--sep` y esquinas redondeadas.
- Menú: la barra vertical de color de cada comida no tiene el mismo alto en todas las filas: alinéala.
Colores fijos: no hay que cambiar ninguno. Avisos de `avisos-V9B.txt`: ninguno es real.
