# TASK-019 (TS1) · Plantillas: aviso accesible y confirmar antes de borrar

Cambia SOLO `prototype/src/screens/TemplateSheet.tsx`. Lee solo las líneas 48-56, 86-92 y 150-158.

1. Línea ~89: `{message && <p className="hint">{message}</p>}` → `{message && <p className="hint" role="status">{message}</p>}` (así «Plantilla guardada.» se anuncia en lectores de pantalla).
2. `handleDelete` (línea ~50): borrar una plantilla no se puede deshacer y hoy basta un toque. Al principio de `if (chosen) {` añade:
   ```ts
   if (!confirm(`¿Borrar la plantilla «${chosen.name}»? No se puede deshacer.`)) return
   ```
   (`chosen` tiene la propiedad `name`; si el tipo no la tiene, usa el texto sin nombre: `¿Borrar esta plantilla? No se puede deshacer.`)
3. Línea ~153: `style={{ display: 'flex', gap: 12, marginTop: 12 }}` → `style={{ display: 'flex', gap: 'var(--sp-3)', marginTop: 'var(--sp-3)' }}`.

No cambies nada más. Comprueba con `npm --prefix prototype run check`. Resume en 3 líneas.
