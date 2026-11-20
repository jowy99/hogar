# TASK-019 (LK1) · Acceso retirado: ofrecer otro hogar

Cambia SOLO `prototype/src/screens/LockedScreen.tsx`. No leas otros archivos.

Cuando a alguien le retiran el acceso (`reason === 'revoked'`), la pantalla no ofrece ninguna salida. Al olvidar el hogar activo y recargar, la app muestra la pantalla «Tu hogar», donde se puede crear uno o unirse con un enlace.

1. Importa `import { clearActiveHousehold } from '../state/household'` (función sin argumentos que olvida el hogar activo en este dispositivo).
2. Después del bloque `{reason === 'expired' && (…)}`, añade:
   ```tsx
   {reason === 'revoked' && (
     <div className="locked-actions">
       <TextButton onClick={() => { clearActiveHousehold(); location.reload() }}>Crear o unirme a otro hogar</TextButton>
     </div>
   )}
   ```
No cambies nada más. Comprueba con `npm --prefix prototype run check`. Resume en 3 líneas.
