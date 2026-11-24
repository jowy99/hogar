# TASK-026 (G3) · Remates de escritorio
FILES: prototype/src/ui/Sheet/Sheet.css prototype/src/themes/estilos.css prototype/src/screens/AuthScreen.css prototype/src/ui/Scene/Scene.tsx
E2E: escritorio|responsive|acceso|pedir|#hoy
COMMIT: fix(escritorio): esquinas de las hojas, alineación y acceso
PATCH:
PRE:

Visto en captura. Solo esto, tal cual. No leas `REGLAS-UI.md`, sin imágenes, git ni documentos.
1. `Sheet.css`, dentro de `@media (min-width:900px)`: añade `.sheet-footer{border-radius:0 0 19px 19px}`.
2. `estilos.css`, en la regla `.hoy-head .large-acts` de Postal (`position:absolute;right:0;bottom:3px`): `bottom:3px` pasa a `bottom:15px` y, justo detrás de esa línea, añade: `@media (min-width:900px) and (max-height:560px){:root[data-skin="postal"] .hoy-head{min-height:220px}.shell > .scene.tall{height:300px}}`.
3. `Scene.tsx`, función `spots`: `sun: wide ? c + col * 0.14 : W * 0.5` pasa a `sun: wide ? c + col * 0.14 : W > 600 ? W * 0.72 : W * 0.5`, y `boat: wide ? c + col * 0.02 : W * 0.24` pasa a `boat: wide ? c + col * 0.02 : W > 600 ? W * 0.5 : W * 0.24`.
4. `AuthScreen.css`, en la última regla `@media (min-width:900px)` de Postal añade: `:root[data-skin="postal"] .auth{place-items:start center;padding-top:var(--sp-4)}:root[data-skin="postal"] .auth-tag{font-size:40px}:root[data-skin="postal"] .auth-sub{color:var(--skyfg);font-weight:600}`.
Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 3 líneas y la última debe ser exactamente:
ESTADO: HECHO
