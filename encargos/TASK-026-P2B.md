# TASK-026 (P2B) · Proponer semana: acción con su propio nombre
FILES: prototype/src/screens/AutoMenuSheet.tsx
E2E: menú automático|comidas completas
COMMIT: fix(menu): la acción de repetir platos no duplica el nombre del filtro
PATCH:
PRE:

La E2E `ampliaciones › menú automático` falla: hay dos botones llamados «Permitir repetir platos». Solo en `AutoMenuSheet.tsx`, en la línea de `<Sheet …>`: la condición `n === 0 && hasGaps && !allowRepeat` pasa, en los dos sitios, a `!hasProposals && hasGaps && !allowRepeat`, y el texto `'Permitir repetir platos'` de `confirmLabel` pasa a `'Completar repitiendo platos'`. El filtro de arriba no cambia. En el orden del `confirmLabel`, deja primero `busy` y `n > 0`. Sin git, documentos ni imágenes. Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 2 líneas y la última debe ser exactamente:
ESTADO: HECHO
