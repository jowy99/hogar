# TASK-019 (UI3) · Añadir tarea desde la pantalla Tareas

Cambia SOLO `prototype/src/screens/TareasScreen.tsx`. No leas otros archivos: todo lo necesario está aquí.

Hoy solo se pueden crear tareas desde Hoy. En Hoy la cabecera usa:
```tsx
<HeaderButton label="Añadir" hidden={{ after: 'tarea' }} onClick={() => setSheet(true)} strong />
<NewTaskSheet open={sheet} onClose={() => setSheet(false)} defaultDate={TODAY} />
```

Cambios en `TareasScreen.tsx`:
1. Imports: añade `HeaderButton` al import de `'../ui'`; añade `import { NewTaskSheet } from './NewTaskSheet'` y `import { TODAY } from '../state/dates'`.
2. Estado: `const [sheet, setSheet] = useState(false)` junto a `view`.
3. En `<LargeTitleHeader title="Tareas" …>` añade la prop:
   `actions={<HeaderButton label="Añadir" hidden={{ after: 'tarea' }} onClick={() => setSheet(true)} strong />}`
4. Justo después del cierre de `<LargeTitleHeader … />`, añade:
   `<NewTaskSheet open={sheet} onClose={() => setSheet(false)} defaultDate={TODAY} />`

No cambies nada más. Comprueba con `npm --prefix prototype run check`. Resume en 3 líneas.
