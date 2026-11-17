# TASK-011 (SEC4) · Limpieza completa de metadatos en JPEG (auditoría S-04, parte JPEG)

Actúas como **agente de backend**. Modifica SOLO `server/src/attachments/strip.ts` y crea `server/test/strip.test.ts`. No leas otros archivos salvo las 20 primeras líneas de `server/test/attachments.test.ts` (para ver cómo se importan módulos en las pruebas: `node:test`, `node:assert`, rutas con `.ts`).

**Si una prueba falla, corrige el código: nunca cambies la aserción.**

Hoy `stripJpegMetadata` quita solo APP1 (Exif/XMP) y copia **todo** desde el inicio de la imagen (FF DA) hasta el final, incluidos bytes añadidos tras el fin de imagen (FF D9). También deja APP13 (IPTC, puede llevar autor y ubicación), COM (comentarios) y el resto de APPn.

Cambios en `stripJpegMetadata`:
1. **Segmentos que se conservan** antes de FF DA: APP0 (`0xe0`, JFIF), APP2 (`0xe2`, perfil de color ICC), APP14 (`0xee`, Adobe, afecta al color) y todos los que no son APPn ni COM (tablas DQT, DHT, SOFn, DRI…). **Se quitan**: APP1, APP3-APP13, APP15 (`0xe1`, `0xe3`-`0xed`, `0xef`) y COM (`0xfe`).
2. **Corte en el fin de imagen**: desde FF DA, recorre los bytes y corta en el primer `FF D9` (en los datos comprimidos un `FF` real va seguido de `00` o de un RST `D0`-`D7`, así que el primer `FF D9` es el fin). Copia hasta `FF D9` incluido. Si no hay `FF D9`, devuelve `null` (archivo incompleto).
3. Actualiza el comentario de la función para que describa lo que hace ahora.

Pruebas (`server/test/strip.test.ts`), construyendo JPEG mínimos a mano con `Buffer.from([...])`:
- `FF D8` + APP0 (`FF E0 00 04 AA BB`) + APP1 (`FF E1 00 04 11 22`) + COM (`FF FE 00 04 33 44`) + APP13 (`FF ED 00 04 55 66`) + DQT (`FF DB 00 04 01 02`) + SOS y datos (`FF DA 00 02 12 34 FF 00 56`) + `FF D9` + basura (`DE AD BE EF`) → el resultado contiene APP0 y DQT, **no** contiene los bytes de APP1, COM ni APP13, termina exactamente en `FF D9` y no contiene `DE AD BE EF`.
- Sin `FF D9` → `null`.
- No empieza por `FF D8` → `null`.
- Un `FF D0` (RST) dentro de los datos comprimidos no corta la imagen.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix server test 2>&1 | tail -15` y `npm --prefix server run typecheck 2>&1 | tail -10`. Repite hasta que pasen.
