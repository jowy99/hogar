# TASK-026 (E5) · Nombres tapados y cabecera del menú
FILES: prototype/src/screens/HoyScreen.css prototype/src/screens/*.css
E2E: #compra|#hoy|#menu|Menú: mover|comidas completas
COMMIT: fix(hoy): el plato ya no tapa el nombre; días del menú legibles
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md`. El diseño está decidido: aplícalo tal cual, no lo interpretes ni amplíes. Archivos: solo los de FILES. No cambies lógica ni nombres accesibles. Máximo 15 minutos y 3 imágenes. Capturas al final: `hoy movil citrico oscuro`, `menu portatil lavanda claro`, `compra movil lavanda claro`. Sin SOLAPADO, APRETADO, RECORTADO, DESBORDE ni TÁCTIL. Termina con `ESTADO: HECHO`.

1. `hoy movil citrico oscuro`: comprueba que el plato no tapa «Tortilla de patatas» en «Cena». Si lo tapa, en `:root[data-skin="mosaico"] .td-cena .td-name`, solo por debajo de 900 px: `font-size:26px;max-width:56%;z-index:1`. Si no, no toques nada.
2. `menu portatil lavanda claro`: cada cabecera pone «LUN» a la izquierda y «23» pegado al día siguiente. Busca con Grep esa cabecera en los CSS y ponla `justify-content:flex-start;gap:6px` (día y número juntos a la izquierda).
3. `compra movil lavanda claro`: el hueco antes de «Por comprar» es el doble que los demás. En `CompraScreen.css`: `.compra-main > :first-child .gsec:first-child,.compra-main > .gsec:first-child{margin-top:0}`. Debe quedar a 24 px del aviso.
4. `semana tablet lavanda claro`: en `HoyScreen.css`, dentro de `@media (min-width:700px)`, la primera columna de `.wk-col` pasa de 104px a 128px, y `.wk-col .wk-items > * + *{border-top:0}` para quitar la línea suelta.
