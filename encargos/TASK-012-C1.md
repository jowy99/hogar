# TASK-012 (C1) · La sincronización usa la cookie de sesión

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/core/sync/httpAdapter.ts`, `prototype/src/core/sync/httpAdapter.test.ts` y la línea 35 de `prototype/src/state/store.ts`. Lee solo esos archivos (de `store.ts`, solo las líneas 25-40).

## Qué cambia
El servidor ya toma la cuenta de la cookie `sid` (CON-06). La cabecera `x-test-account` solo sirve en pruebas y desarrollo.

1. En `createHttpAdapter`, la opción `accountId: string` pasa a ser `testAccount?: string`.
2. Haz una función interna `headers(extra: Record<string, string> = {})` que devuelva `extra` más `'x-test-account': opts.testAccount` **solo si** `opts.testAccount` tiene valor. Úsala en las cuatro peticiones (`push`, `pull`, `reserveAttachment`, `uploadAttachment`) en lugar de escribir la cabecera a mano.
3. Las cuatro peticiones añaden `credentials: 'include'` para que viaje la cookie.
4. Si la respuesta es `401`, además de lanzar el error como ahora, emite `globalThis.dispatchEvent?.(new Event('sesion-caducada'))` antes de lanzar. (La app lo escuchará en otro encargo.)
5. `store.ts` línea 35: `createHttpAdapter({ baseUrl: SYNC_URL, testAccount: import.meta.env.VITE_TEST_ACCOUNT })`.

## Pruebas (`httpAdapter.test.ts`)
- Cambia `accountId: 'acc-uuid-1'` / `'acc-1'` por `testAccount: …` donde se cree el adaptador. Las aserciones de la cabecera `x-test-account` se mantienen tal cual.
- La de la línea 266 (`toEqual({ headers: { 'x-test-account': 'acc-1' } })`) pasa a `toEqual({ headers: { 'x-test-account': 'acc-1' }, credentials: 'include' })`.
- Añade: sin `testAccount`, `push` no envía `x-test-account` y sí `credentials: 'include'`.
- Añade: con una respuesta `401`, se emite el evento `sesion-caducada` (escúchalo con `globalThis.addEventListener` y quítalo al final) y la promesa se rechaza.
**No relajes ninguna otra aserción.**

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run build 2>&1 | tail -20`, `npm --prefix prototype run lint 2>&1 | tail -10` y `npm --prefix prototype test 2>&1 | tail -20`.
