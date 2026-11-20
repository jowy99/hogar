# TASK-019 (FE1) · Mensajes de error con el mismo estilo en todas las hojas

Cambio mecánico en TRES archivos. No leas nada más que las líneas citadas.

La clase `form-error` (ya existe en `base.css`) pinta el error en el color de aviso. Casi todas las hojas usan `className="hint form-error"`; estas tres usan solo `"hint"` y el error sale en gris como una nota:

1. `prototype/src/screens/NewTaskSheet.tsx` línea 33: `className="hint" role="alert"` → `className="hint form-error" role="alert"`.
   En la línea 34, `style={{ marginTop: 24 }}` → `style={{ marginTop: 'var(--sp-6)' }}`.
2. `prototype/src/screens/CompraScreen.tsx` línea 190: `className="hint" role="alert"` → `className="hint form-error" role="alert"`.
3. `prototype/src/screens/PerfilScreen.tsx` línea 154: `className="hint" role="alert"` → `className="hint form-error" role="alert"`.

No cambies nada más. Comprueba con `npm --prefix prototype run check`. Resume en 3 líneas.
