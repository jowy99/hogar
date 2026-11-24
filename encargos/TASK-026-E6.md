# TASK-026 (E6) · Botón + redondo en lugar de la barra de añadir
FILES: prototype/src/screens/HoyScreen.tsx prototype/src/screens/TareasScreen.tsx prototype/src/screens/CompraScreen.tsx prototype/src/ui/QuickAdd/QuickAdd.tsx prototype/src/ui/QuickAdd/QuickAdd.css prototype/src/ui/index.ts prototype/e2e/teclado.spec.ts
E2E: #hoy|#tareas|#compra|[Cc]ompra|teclado|Tareas: arrastrar|editar una tarea|plan de limpieza|persistencia sin red|súper
COMMIT: feat(añadir): botón redondo en Hoy, Tareas y Compra
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md`. El diseño lo ha elegido el usuario: aplícalo tal cual. Archivos: solo los de FILES. Capturas al final: `hoy movil lavanda claro` y `compra movil oceano oscuro`. Termina con `ESTADO: HECHO`.

1. `HoyScreen.tsx`: sustituye `<QuickAdd … />` por `<QuickAction label="Nueva tarea" onClick={…} />`, con la misma función que tenía `onDetails`. Conserva la condición `canEdit`.
2. `TareasScreen.tsx`: igual, con su `onDetails` y sus condiciones.
3. `CompraScreen.tsx`: `<QuickAction label="Nuevo artículo" onClick={() => setSheet(true)} />`.
4. Quita en esas tres pantallas los imports y funciones que queden sin usar (`QuickAdd`, `parseItem`…). No borres `src/core/quickAdd.ts` ni sus pruebas.
5. `QuickAdd.tsx`: borra el componente `QuickAdd` (nadie lo usa ya) y deja `QuickAction`. Quita su export de `ui/index.ts` si lo tiene.
6. `QuickAdd.css`: deja solo las reglas de `.qadd-one` y `.qadd-full`. `QuickAction` pasa a usar solo la clase `qadd-one` (sin `qadd`). Conserva estas tres, adaptadas:
```css
.sheet-open .qadd-one{visibility:hidden}
@media (max-width:899px){.content:has(.qadd-one){padding-bottom:calc(150px + env(safe-area-inset-bottom,0px))}}
@media (min-width:900px){.qadd-one{display:none}}
```
7. `e2e/teclado.spec.ts` línea 80: `'Añadir tarea con detalles'` pasa a `'Nueva tarea'`. Es el único cambio permitido en pruebas.
8. Si alguna E2E encuentra dos botones con el mismo nombre, dilo en el resumen; no cambies la prueba.
