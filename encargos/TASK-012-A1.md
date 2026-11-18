# TASK-012 (A1) · Validación de acceso en el cliente

Actúas como **agente de frontend**. Crea SOLO `prototype/src/core/authValidation.ts` y `prototype/src/core/authValidation.test.ts`. Lógica pura, sin React. No leas otros archivos.

**Si una prueba falla, corrige el código: nunca cambies la aserción.** Estas reglas son de ayuda en el cliente; el servidor vuelve a validarlo todo.

```ts
export function normalizeEmail(raw: string): string            // recorta espacios y pasa a minúsculas
export function emailError(raw: string): string | null           // null si vale
export function passwordIssues(pw: string, ctx?: { email?: string; name?: string }): string[]   // [] si vale
export function codeError(raw: string): string | null            // código de 6 cifras
export function normalizeCode(raw: string): string               // quita espacios y guiones
```

## Reglas y textos exactos
- **`emailError`** (sobre el correo normalizado):
  - vacío → `'Escribe tu correo.'`
  - sin un único `@`, o sin texto a ambos lados, o el dominio sin un punto que no sea el primero ni el último carácter, o con espacios dentro, o más de 254 caracteres → `'Revisa el correo: falta algo (por ejemplo, ana@ejemplo.es).'`
- **`passwordIssues`** (devuelve todos los que apliquen, en este orden):
  - menos de 10 caracteres → `'Usa al menos 10 caracteres.'`
  - más de 128 → `'Usa como mucho 128 caracteres.'`
  - está en esta lista (sin distinguir mayúsculas): `123456789012`, `contraseña`, `contrasena1`, `password123`, `qwertyuiop`, `1234567890`, `iloveyou123`, `holahola123` → `'Esa contraseña es demasiado común.'`
  - contiene la parte local del correo (lo que va antes de `@`, si tiene 4 o más caracteres) o el nombre (si tiene 4 o más), sin distinguir mayúsculas → `'No uses tu nombre ni tu correo en la contraseña.'`
  - **No** exijas mayúsculas, números ni símbolos (las frases largas son mejores).
- **`normalizeCode`**: quita espacios, guiones y puntos.
- **`codeError`** (sobre el código normalizado): vacío → `'Escribe el código de 6 cifras.'`; si no son exactamente 6 dígitos → `'El código tiene 6 cifras.'`

## Pruebas
- `normalizeEmail('  Ana@Ejemplo.ES ')` → `'ana@ejemplo.es'`.
- `emailError('')`, `emailError('ana')`, `emailError('ana@')`, `emailError('@ejemplo.es')`, `emailError('ana@ejemplo')`, `emailError('ana@.es')`, `emailError('ana @ejemplo.es')` → mensaje de error; `emailError('ana@ejemplo.es')` → `null`.
- `passwordIssues('corta')` contiene `'Usa al menos 10 caracteres.'`; `passwordIssues('Password123')` contiene `'Esa contraseña es demasiado común.'`; `passwordIssues('anaperez-2026!', { email: 'anaperez@ejemplo.es' })` contiene el de nombre o correo; `passwordIssues('una frase larga sin números')` → `[]`.
- `normalizeCode('123 456')` y `normalizeCode('123-456')` → `'123456'`; `codeError('12345')` → `'El código tiene 6 cifras.'`; `codeError('12a456')` → error; `codeError('123456')` → `null`.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run build 2>&1 | tail -20`; `npm --prefix prototype test -- src/core/authValidation.test.ts 2>&1 | tail -30`. Repite hasta que pasen.
