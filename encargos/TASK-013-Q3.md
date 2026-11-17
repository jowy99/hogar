# TASK-013 (Q3) · Afinar la prueba de objetivos táctiles

Actúas como **agente de frontend**. Modifica SOLO `prototype/e2e/responsive.spec.ts`, líneas 62-90 (el bloque «2. Objetivos táctiles»). No cambies la app. No leas otros archivos.

1. **Fallo de precedencia:** `if (w >= 36 || h >= 36 && (hasTinyClass || parentHasToken)) continue` deja pasar cualquier elemento de 36 px de ancho aunque mida 20 de alto. Debe ser `if (w >= 36 && h >= 36 && (hasTinyClass || parentHasToken)) continue`.
2. **Ignora lo que no se ve ni se puede usar:** salta los elementos con `el.closest('[inert], [aria-hidden="true"]')` (por ejemplo, hojas cerradas).
3. **Casillas dentro de una etiqueta:** para `input[type="checkbox"]` o `input[type="radio"]`, si `el.closest('label')` existe y su rectángulo mide al menos 44 px de alto, no es un fallo (la etiqueta entera es la zona pulsable).
4. Usa `el instanceof HTMLElement` antes de leer `offsetParent` (hoy TypeScript lo acepta por casualidad).

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run e2e -- e2e/responsive.spec.ts --project=chromium --reporter=line 2>&1 | tail -40`. **No relajes nada más.** Copia en tu respuesta final los fallos que queden.
