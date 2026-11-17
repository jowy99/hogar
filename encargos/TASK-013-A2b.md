# TASK-013 (A2b) · Correcciones de la hoja «Proponer semana»

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/screens/AutoMenuSheet.tsx`. No leas otros archivos.

1. **Los huecos no se pueden añadir**, así que no son seleccionables: en el `useEffect` que inicializa `selected`, mete solo las claves de `result.proposals` (borra el bucle de `result.gaps`). En la sección «Sin propuesta», quita `checked` y `onCheck` de los `ListRow`.
2. `n` debe contar solo propuestas seleccionadas: `const n = result.proposals.filter((p) => selected.has(`${p.date}|${p.slot}`)).length`. Úsalo también dentro de `aplicar`.
3. **Doble pulsación:** al principio de `aplicar`, `if (busy) return`.
4. **Copia de la propuesta al aplicar:** guarda en una variable local `const toAdd = result.proposals.filter(…seleccionadas…)` antes del primer `await` y recorre `toAdd` (al añadir comidas el estado cambia y `result` se recalcula).
5. Sustituye la función anónima autoejecutada que agrupa por día por un `useMemo` llamado `byDate` (un `Map<string, Proposal[]>` ordenado por fecha) declarado junto a los demás hooks. Define `type Proposal = ReturnType<typeof proposeWeek>['proposals'][number]` arriba y úsalo también en el valor vacío del primer `useMemo` en lugar del tipo escrito a mano.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run lint 2>&1 | tail -20`.
