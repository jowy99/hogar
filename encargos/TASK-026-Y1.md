# TASK-026 (Y1) · «Sincronizar ahora» envía también lo que se acaba de guardar
FILES: prototype/src/core/sync/singleFlight.ts prototype/src/core/sync/singleFlight.test.ts prototype/src/state/store.ts
E2E: offline|persistencia sin red|actualizaci
COMMIT: fix(sync): la sincronización manual no se pierde si ya había otra en marcha
PATCH:
PRE:

Fallo: si hay una sincronización en marcha que ya leyó la cola, «Sincronizar ahora» se une a ella y el cambio recién guardado no sale hasta la siguiente. Aplícalo tal cual. Sin git, documentos ni imágenes. `src/core` no importa React. Si una prueba falla, corrige el código, nunca la aserción.
1. `core/sync/singleFlight.ts`, exacto:
```ts
/** Una ejecución a la vez. Quien llama con otra en marcha espera a que acabe y, si queda trabajo, lanza una más (solo una). */
export function singleFlight(run: () => Promise<void>, pending: () => boolean): () => Promise<void> {
  let current: Promise<void> | null = null
  const start = (): Promise<void> => (current ??= run().finally(() => { current = null }))
  return () => (current ? current.then(() => (pending() ? start() : undefined)) : start())
}
```
2. `core/sync/singleFlight.test.ts` (vitest), con promesas que se resuelven a mano: (a) sin nada en marcha, llama a `run` una vez; (b) dos llamadas a la vez sin trabajo pendiente: `run` una sola vez; (c) segunda llamada con trabajo pendiente: `run` dos veces, la segunda después de acabar la primera; (d) tres llamadas a la vez con trabajo pendiente: `run` dos veces, no tres; (e) si el trabajo sigue pendiente siempre, no entra en bucle: `run` dos veces.
3. `state/store.ts`: sustituye `let inFlight…` y la línea de `export const syncNow` por `export const syncNow = singleFlight(doSync, () => state.sync.pending > 0)`, colocada DESPUÉS de la definición de `doSync`, con el comentario `/** Una sola sincronización a la vez; la manual repite si quedó algo sin enviar. */`. Importa `singleFlight`. Como `const`, comprueba que nadie la use antes de definirse al cargar el módulo (solo dentro de funciones).
Comprueba con `npm --prefix prototype run check`.
Tu respuesta final es un mensaje de 3 líneas y la última debe ser exactamente:
ESTADO: HECHO
