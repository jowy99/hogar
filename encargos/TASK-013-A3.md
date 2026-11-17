# TASK-013 (A3) · Avisos agrupados en Menú y «Permitir repetir» en Proponer semana

Actúas como **agente de frontend**. Modifica SOLO `prototype/src/screens/MenuScreen.tsx` y `prototype/src/screens/AutoMenuSheet.tsx`. No leas otros archivos.

## 1. `MenuScreen.tsx`: agrupa los avisos repetidos por persona
Hoy, si un ingrediente afecta a Leo y a Nora, salen dos líneas iguales («Revisar caldo de pollo · Leo» y «… · Nora») y el banner cuenta dos avisos.
- Crea `function groupIssues(list: MenuIssue[]): { kind: MenuIssue['kind']; text: string }[]` que agrupe por `kind` + ingrediente (en minúsculas) + restricción para `allergen`, por `kind` + ingrediente para `review`, y deja `repeat` tal cual. Las personas se juntan con `', '` y la última con `' y '` («Leo y Nora», «Ana, Leo y Nora»).
- Textos: `allergen` → `` `Contiene ${ingrediente} · ${personas} (${restricción})` ``; `review` → `` `Revisar ${ingrediente} · ${personas}` ``; `repeat` → su `message`.
- Usa `groupIssues(mealIssues)` en el subtítulo de cada comida, y el banner cuenta **la suma de grupos** de todas las comidas, no los avisos sueltos.
- Borra la función `issueText` y `nameOf` si dejan de usarse.

## 2. `AutoMenuSheet.tsx`: «Permitir repetir platos»
Con pocas recetas, todos los huecos salen «No quedan recetas sin repetir esta semana». La especificación permite repetir como excepción expresa.
- Estado `const [allowRepeat, setAllowRepeat] = useState(false)` (vuelve a `false` al abrir).
- Pásalo a `proposeWeek`: `allowRepeat: allowRepeat ? s.recipes.map((r) => r.id) : undefined`, y añade `allowRepeat` a las dependencias del `useMemo`.
- Debajo del texto inicial, una fila: `<ChipBar label="Opciones"><Chip label="Permitir repetir platos" selected={allowRepeat} onToggle={() => setAllowRepeat((v) => !v)} /></ChipBar>` (importa `Chip` y `ChipBar` de `'../ui'`).
- Si hay huecos y `!allowRepeat`, debajo de la sección «Sin propuesta» añade `<p className="hint">Añade más recetas o permite repetir platos para completar la semana.</p>`.

Comprueba con estas órdenes desde la raíz (no uses `npx` ni `cd`, no están permitidos): `npm --prefix prototype run build 2>&1 | tail -20` y `npm --prefix prototype run lint 2>&1 | tail -20`.
