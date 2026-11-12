# TASK-004 (S7) · Perfil de comensal: restricciones y gustos (Q-09)

Actúas como **agente de backend**. Decisión del usuario (`ARCHITECTURE.md`, «Decisiones del usuario», Q-09): cada persona registra sus restricciones alimentarias y un administrador del hogar también puede asignarlas; la app las lee; la app recuerda los gustos de cada integrante, de forma visible y editable. Node ejecuta TypeScript sin compilar: nada de `enum`, `namespace` ni `import x = require()`. Sin dependencias nuevas.

## Parte 1 · Contrato (`contracts/`)
1. `contracts/schemas/member-profile.json` (JSON Schema 2020-12, `$id` `https://organizador.local/schemas/member-profile.json`, copia el estilo de `meal.json`, `additionalProperties: false`):
   - `accountId` (uuid, obligatorio).
   - `restrictions`: array (máx. 30) de `{ kind: "allergy"|"intolerance"|"diet", label: string 1–60, strict: boolean }`.
   - `tastes`: array (máx. 100) de `{ label: string 1–60, sentiment: "likes"|"dislikes", confirmed: boolean }`. `confirmed: false` = sugerencia de la app pendiente de que la persona la acepte.
   - `consentAt`: `string` `date-time` o `null` (consentimiento explícito para datos de salud).
   - Obligatorios: `accountId`, `restrictions`, `tastes`, `consentAt`.
2. Añade `"memberProfile"` al `enum` de `entityType` en `contracts/schemas/operation.json`.
3. Fixtures: `fixtures/valid/member-profile-nora.json` (Nora `e1e1e1e1-0000-0000-0000-000000000004`, alergia estricta «frutos secos», le gusta «macarrones», sugerencia sin confirmar «no le gustan las setas»); `fixtures/invalid/member-profile-bad-kind.json` (`kind: "medical"`) y `fixtures/invalid/member-profile-long-label.json` (label de 61 caracteres).
4. En `contracts/`: `npm run types` y luego `npm test` hasta que pase.

## Parte 2 · Servidor (`server/`)
1. `server/src/access.ts`, en `canWrite`, **antes** de la regla general de admin/adult: si `entity.type === 'memberProfile'`:
   - `create`/`update`: permitido si `viewer.role === 'admin'` o `entity.data.accountId === viewer.accountId` (también para menores: su propio perfil).
   - `delete`: solo `admin`.
   - Cualquier otro caso → `false` (un adulto no administrador no edita el perfil de otra persona).
   - Lectura: sin audiencia, la ve cualquier miembro del hogar (`canSee` ya lo hace; no lo cambies).
2. `server/src/sync/push.ts`, para `memberProfile`:
   - `create`: `payload.accountId` debe ser miembro del hogar (`memberships`) y no debe existir otro `memberProfile` no borrado del mismo hogar con ese `accountId`; si no → `rejected VALIDATION_FAILED`.
   - `update`: `payload.accountId` debe ser igual al `data.accountId` actual; si no → `rejected VALIDATION_FAILED`. El permiso se comprueba con los datos **actuales** de la entidad.
   - Valida `payload` con `validator('member-profile.json')` de `server/src/schemas.ts` en `create` y `update`; inválido → `rejected VALIDATION_FAILED`.
3. Pruebas en `server/test/access.test.ts` (unitarias de `canWrite` para `memberProfile`) y en `server/test/profiles.test.ts` (copia el estilo de `server/test/permissions.test.ts`, datos sembrados con `POST /sync/push`):
   1. Nora crea su propio perfil → `applied`.
   2. Ana (admin) añade una alergia al perfil de Nora → `applied`.
   3. Leo (adulto, no admin) intenta editar el perfil de Nora → `FORBIDDEN`; Leo crea el suyo → `applied`.
   4. Leo y Nora reciben el perfil de Nora en `GET /sync/pull` (la app puede leerlo); Carla con el Hogar Ana → 404.
   5. Segundo perfil para Nora → `VALIDATION_FAILED`; perfil para Carla en el Hogar Ana → `VALIDATION_FAILED`.
   6. Ana intenta cambiar el `accountId` de un perfil en un `update` → `VALIDATION_FAILED`.
   7. Nora intenta borrar su perfil → `FORBIDDEN`; Ana lo borra → `applied`.
   8. Payload con `kind: "medical"` → `VALIDATION_FAILED`.
4. Ejecuta `npm test` y `npm run typecheck` en `server/` hasta que pasen todas (las anteriores también).
