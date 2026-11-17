# TASK-013 (S1b) · Ajustes de los pasillos del súper

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/core/aisles.ts` y `prototype/src/core/aisles.test.ts` (añade pruebas al final). No leas otros archivos.

**Si una prueba falla, corrige el código: nunca cambies la aserción.**

1. **Prefijos:** algunas palabras son raíces (`congelad`). Hoy `wordBoundaryMatch` exige palabra completa y «Congelados» no casa. Permite que una palabra clave que **termina en guion** sea prefijo: escribe la raíz como `'congelad-'` en la lista y, en `wordBoundaryMatch`, si termina en `-` quita el guion y comprueba `\b` + raíz sin límite final.
2. **Plurales en -es:** además de `+s`, acepta `+es` («limón» → «Limones» ya normalizado como «limones»; «melocotón» → «melocotones»). Añade `melocoton` y `kiwi` a fruta.
3. **Devuelve los originales:** `groupByAisle` copia cada artículo (`{ ...item }`) y devuelve copias. Devuelve los **mismos objetos** de entrada (la entrada sigue sin mutarse porque no se modifica ningún objeto; solo se crean arrays nuevos).
4. **Higiene personal:** añade a `limpieza` `'pasta de dientes'`, `'champu'`, `'gel de ducha'`, `'desodorante'`, `'cepillo de dientes'`. «Pasta de dientes» debe ir a limpieza, no a despensa (las frases de varias palabras ya se comprueban antes).
5. Pruebas: «Guisantes congelados» y «Pizza congelada» → congelados; «Limones» → fruta; «Melocotones» → fruta; «Pasta de dientes» → limpieza; «Pasta» → despensa; `groupByAisle(items)[0].items[0]` es `===` al objeto de entrada.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20`; `npm --prefix prototype test -- src/core/aisles.test.ts 2>&1 | tail -30`. Repite hasta que pasen.
