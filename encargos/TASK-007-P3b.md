# TASK-007 (P3b) · Correcciones del plan de limpieza en la app

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/state/cleaningPlan.ts`, `prototype/src/screens/PlannerSheet.tsx` y `prototype/src/screens/RutinasView.css` (si no existe, créalo e impórtalo en `RutinasView.tsx` con `import './RutinasView.css'`). No leas otros archivos.

## `cleaningPlan.ts`
1. **Fallo:** `kept` se calcula como `occ.taskRef.assigneeId === p.accountId`. Si la misma persona cambia de hora, queda como «mantenida» y **el cambio de hora no se aplica**. Cámbialo a `const kept = p.reason === 'Se mantiene el plan anterior'` y usa `reason: p.reason` sin reescribirlo.
2. **Simplifica** el mapa del plan anterior: `const previousTask = new Map<string, Task>()` (importa `type Task` de `'../core/model'`), con clave `occurrenceId` y valor la tarea encontrada. Borra el tipo complicado `{ task: …; taskRef: … }` y adapta los usos (`previousTask.get(id)`, `[...previousTask.values()]`).
3. Extrae `function previousTaskFor(s: AppState, turn: { routine: { title: string }; occurrence: { date: string } }): Task | undefined` (la búsqueda por `title`, `date` y `time`) y úsala en `cleaningPlan` y en `applyCleaningPlan` para no repetirla.
4. Pasa `previous` a `plan` siempre (un array vacío es válido); quita el `previous.length ? previous : undefined`.

## `PlannerSheet.tsx`
5. **Fallo:** si no hay propuestas pero sí huecos sin cubrir, «Aplicar» no hace nada y la hoja no se cierra. Si `plan.items.length === 0` o todas son `kept`, el botón cierra (`onClose()`).
6. Si `applyCleaningPlan` lanza un error, `busy` se queda en `true` para siempre. Usa `try { … } finally { setBusy(false) }` y, si hay error, muéstralo en `<p className="hint form-error" role="alert">` dentro de la hoja con el texto «No se ha podido aplicar el plan. Inténtalo de nuevo.» (estado `error`).
7. No devuelvas `null` cuando la hoja está cerrada: siempre pinta `<Sheet>` (con contenido vacío si `plan` es `null`) para que se vea la animación de cierre.
8. Agrupa por día con un `Map<string, PlanItem[]>` construido una vez, en lugar de filtrar dentro del `map` (hoy es cuadrático).

## `RutinasView.css`
9. La clase `toolbar-actions` no tiene estilos. Añade: `.toolbar-actions{display:flex;justify-content:flex-end;padding:4px 16px 0}`.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run lint 2>&1 | tail -20`. Repite hasta que no haya errores.
