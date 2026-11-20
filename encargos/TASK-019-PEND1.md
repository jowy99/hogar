# TASK-019 (PEND1) · Pendientes menores del repaso

Cambios pequeños en TRES archivos. Lee solo las líneas citadas.

1. `prototype/src/screens/CompraScreen.tsx` (línea ~97): el aviso `<p className="hint">La pantalla se mantiene encendida mientras compras.</p>` aparece al activar «Por pasillos». Añade `role="status"` al `<p>` para que se anuncie.

2. `prototype/src/screens/HouseholdSection.tsx` (líneas 25-28): si fallan las invitaciones, hoy no se avisa. Cambia
   ```ts
   if (!ir.ok) return
   ```
   por
   ```ts
   if (!ir.ok) { setError(ir.error); return }
   ```

3. `prototype/src/ui/Chip/Chip.tsx`: `TokenChip` y `AddTokenChip` no se usan en ninguna parte (compruébalo con `grep -rn "TokenChip" prototype/src`). Si de verdad no aparecen fuera de `Chip.tsx`, borra las dos funciones de `Chip.tsx` y, en `prototype/src/ui/Chip/Chip.css`, borra las reglas que empiezan por `.token` y `.token-add` (y `.token button`). Si alguna se usa, no toques este punto y dilo en el resumen.

Comprueba con `npm --prefix prototype run check`. Resume en 4 líneas.
