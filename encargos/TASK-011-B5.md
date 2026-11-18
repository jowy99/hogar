# TASK-011 (B5) · Envío de correo y verificación de Google y Apple

Actúas como **agente de backend**. Crea SOLO `server/src/auth/mailer.ts`, `server/src/auth/oidc.ts` y `server/test/auth-oidc.test.ts`. Puedes instalar **una** dependencia: `npm --prefix server install jose@5` (librería mantenida para verificar tokens JWT; ninguna otra). No leas otros archivos salvo las 10 primeras líneas de `server/test/strip.test.ts`.

**Si una prueba falla, corrige el código: nunca cambies la aserción.**

## 1. `mailer.ts`
```ts
export interface Mail { to: string; subject: string; text: string }
export interface Mailer { send(mail: Mail): Promise<void> }
/** Desarrollo y pruebas: guarda los correos en memoria (y los muestra en consola solo si LOG_MAIL=1). Nunca en producción. */
export function createMemoryMailer(): Mailer & { sent: Mail[] }
/** Producción: API HTTP de Resend con `fetch` (sin SDK). Lanza un error sin el contenido del correo si la respuesta no es 2xx. */
export function createResendMailer(opts: { apiKey: string; from: string }): Mailer
export function mailerFromEnv(env: NodeJS.ProcessEnv): Mailer
   // si RESEND_API_KEY y MAIL_FROM existen → Resend; si no, memoria
```
Resend: `POST https://api.resend.com/emails` con cabecera `Authorization: Bearer <apiKey>`, `Content-Type: application/json` y cuerpo `{ from, to: [to], subject, text }`. No registres la clave ni el cuerpo.

## 2. `oidc.ts`
```ts
export interface VerifiedIdentity { subject: string; email: string; emailVerified: boolean; name?: string }
export type IdTokenVerifier = (idToken: string) => Promise<VerifiedIdentity>   // lanza si no vale
export function createVerifier(opts: { issuer: string | string[]; audience: string; jwks: Parameters<typeof jwtVerify>[1] }): IdTokenVerifier
export function googleVerifier(clientId: string): IdTokenVerifier
   // jwks = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs')); issuer ['https://accounts.google.com', 'accounts.google.com']
export function appleVerifier(clientId: string): IdTokenVerifier
   // jwks = createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys')); issuer 'https://appleid.apple.com'
```
- `createVerifier` usa `jwtVerify(idToken, jwks, { issuer, audience, algorithms: ['RS256'], clockTolerance: 30 })`.
- Exige `sub` (texto no vacío) y `email` (texto); `emailVerified` = `payload.email_verified === true || payload.email_verified === 'true'`; `name` si viene como texto.
- Cualquier fallo (firma, `iss`, `aud`, caducidad, falta de campos) → lanza `new Error('INVALID_TOKEN')`.

## 3. Pruebas (`auth-oidc.test.ts`), sin red
Genera un par de claves en la prueba con `generateKeyPair('RS256')` de `jose`, firma tokens con `SignJWT` y usa como `jwks` una función local `createLocalJWKSet({ keys: [publicJwk] })` (exporta la clave pública con `exportJWK` y ponle `kid` y `alg`).
- Token válido (`iss`, `aud`, `sub`, `email`, `email_verified: true`, caduca en 1 h) → identidad correcta.
- `aud` distinto → lanza `INVALID_TOKEN`; caducado hace 2 minutos → lanza; firmado con otra clave → lanza; sin `email` → lanza.
- `email_verified: 'true'` (texto, como manda Apple) → `emailVerified: true`.
- `createMemoryMailer().send(...)` añade a `sent`.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix server test 2>&1 | tail -15` y `npm --prefix server run typecheck 2>&1 | tail -10`. Repite hasta que pasen.
