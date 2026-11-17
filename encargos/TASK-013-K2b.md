# TASK-013 (K2b) · Correcciones del modo cocina

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/screens/CookMode.tsx` y `prototype/src/screens/CookMode.css`. No leas otros archivos.

1. **La cuenta atrás está congelada.** El intervalo solo devuelve un estado nuevo cuando un temporizador termina, así que la pantalla no se repinta cada segundo. Añade `const [, setTick] = useState(0)` y en el intervalo llama también a `setTick((n) => n + 1)`. Además, crea el intervalo **solo si hay temporizadores** (`useEffect` con dependencia `timers.length > 0`) y límpialo cuando no haya.
2. **Temporizadores que nadie pidió.** Borra el efecto «Al cambiar de paso, añadir temporizadores del paso» (y la referencia `prevI`): los temporizadores solo se inician con el botón «Iniciar temporizador».
3. **Foco al título:** el `h2` necesita `tabIndex={-1}` para poder recibir el foco. Une los dos efectos de foco (montar y desmontar) en uno.
4. **Bloqueo de pantalla:** el navegador lo suelta al cambiar de pestaña o de app. Vuelve a pedirlo en `document.addEventListener('visibilitychange', …)` cuando `document.visibilityState === 'visible'`, y quita el listener al desmontar. Al desmontar, si la petición aún no ha terminado, libera el bloqueo cuando llegue (usa una variable `cancelled`).
5. **Fondo quieto:** añade al final de `prototype/src/screens/CookMode.css` (también puedes tocar ese archivo) la regla `:root:has(.cook){overflow:hidden}` para que la página de detrás no se desplace.
6. **Ingredientes del paso:** quita las anotaciones de tipo `(ing: { name: string; qty: number; unit: string })` repetidas; el tipo ya viene de `Recipe`.
7. El botón de cada temporizador del paso usa `key={st.label}`; si dos tienen la misma etiqueta chocan. Usa `` key={`${i}-${idx}`} `` con el índice del `map`.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run lint 2>&1 | tail -20`.
