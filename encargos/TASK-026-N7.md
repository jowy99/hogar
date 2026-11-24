# TASK-026 (N7) · Barra móvil: se compacta un poco, no se esconde
FILES: prototype/src/ui/TabBar/TabBar.tsx prototype/src/ui/TabBar/TabBar.css prototype/src/ui/QuickAdd/QuickAdd.css
E2E: responsive|teclado|offline|catálogo y detalle|modo cocina|[Cc]ompra
COMMIT: fix(nav): la barra se compacta al bajar sin esconder pestañas
PATCH:
PRE:

Decisión del usuario: al bajar, la barra se hace un poco más pequeña; las cinco pestañas y sus nombres siguen a la vista. Aplícalo tal cual. No leas `REGLAS-UI.md`, sin imágenes, git ni documentos. Criterios: 44 px táctiles siempre, texto de 11 px sin encoger, movimiento reducido.
1. `TabBar.tsx`: el botón pasa a `onClick={() => { expand(); onChange(it.id) }}`. Quita `aria-expanded` y deja `const { expand } = useTabMin(...)`. El resto igual.
2. `TabBar.css`: en el bloque «Encogida al bajar», sustituye el comentario por `/* Al bajar se compacta un poco; las cinco pestañas siguen a la vista. */` y TODAS las reglas que empiezan por `:root.tab-min` (también la de `.shell::after`) por:
```css
  :root.tab-min .tab4{height:54px;width:calc(var(--tw) - 28px);left:calc((100% - var(--tw) + 28px)/2)}
  :root.tab-min .tab4 svg{width:21px;height:21px}
  :root.tab-min .tab4 button{gap:0}
```
   La regla de transición de `.tab4` pasa a `width .3s cubic-bezier(.32,.72,0,1),left .3s cubic-bezier(.32,.72,0,1),height .3s cubic-bezier(.32,.72,0,1)` y añade en esa consulta `.tab4 svg{transition:width .3s,height .3s}`.
3. `QuickAdd.css`: la regla `:root.tab-min .qadd-one{translate:…}` pasa a `translate:0 10px`.
Comprueba con `npm --prefix prototype run check`. Aceptación: con `tab-min` los cinco botones miden 44 px de alto o más.
Tu respuesta final es un mensaje de 3 líneas y la última debe ser exactamente:
ESTADO: HECHO
