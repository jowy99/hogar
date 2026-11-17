# Limpieza (L1) · Quitar las referencias a los bocetos de diseño

El usuario ha pedido borrar los bocetos que sirvieron para elegir el diseño (`reviews/direcciones/`). El borrado de los archivos lo hace otra persona; tú **solo cambias tres líneas de texto**. No toques nada más ni leas otros archivos.

1. `prototype/src/styles/tokens.css`, línea 2: sustituye
   `Dirección visual «Mesa de casa» (aprobada el 12-11-2026, reviews/direcciones/retoque-12-nov.html).`
   por
   `Dirección visual «Mesa de casa» (aprobada el 12-11-2026; patrones en prototype/docs/PATRONES-UI.md).`
2. `prototype/docs/BLOQUES.md`, línea 32: la frase empieza por «Referencia visual obligatoria: `../reviews/direcciones/direcciones-visuales.html`…». Sustituye **la línea entera** por:
   `Referencia visual obligatoria: \`docs/PATRONES-UI.md\` y los tokens de \`src/styles/tokens.css\` («Mesa de casa»). Copia sus valores, no inventes otros.`
3. `HANDOFF.md`, línea 16: sustituye `Diseño: dirección 4 de \`reviews/direcciones/\`.` por `Diseño: «Mesa de casa», patrones en \`prototype/docs/PATRONES-UI.md\`.`

Usa la herramienta Edit con el texto exacto. Al terminar, comprueba con Grep que `reviews/direcciones` ya no aparece en esos tres archivos.
