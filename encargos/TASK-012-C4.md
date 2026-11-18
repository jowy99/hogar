# TASK-012 (C4) · Prueba de extremo a extremo del acceso contra el servidor real

Actúas como **agente de pruebas**. Crea SOLO `prototype/e2e-servidor/acceso.spec.ts`. No toques nada más. Lee solo `prototype/e2e/acceso.spec.ts` (es el modelo) y las 30 primeras líneas de `prototype/e2e-servidor/agenda.spec.ts`.

## Contexto
Estas pruebas corren con `playwright.servidor.config.ts`: la app (http://localhost:4175) habla con el servidor real (http://localhost:8788). La app de estas pruebas está compilada con `VITE_TEST_ACCOUNT`, así que **no** pide acceso al abrir: la pantalla de acceso no se ve. Por eso esta prueba usa **solo la API** con `request` de Playwright, no la página.

```ts
import { test, expect } from '@playwright/test'
const API = 'http://localhost:8788'
const ORIGIN = 'http://localhost:4175'
```
Cada prueba usa un correo único: `` `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@ejemplo.es` ``. Contraseña: `'una frase larga y segura'`. Envía siempre la cabecera `origin: ORIGIN` en los `POST`.
`request` de Playwright guarda y envía las cookies solo dentro del mismo contexto: usa `const ctx = await playwright.request.newContext()` en cada prueba y `await ctx.dispose()` al final.

## Pruebas
1. **Registro, sesión y salida.** `POST /auth/register` `{ name: 'Prueba', email, password }` → 201. `GET /auth/session` → 200 y `account.email === email`. `GET /me` → 200. `POST /auth/logout` → 204. `GET /auth/session` → 401.
2. **Entrada con contraseña.** Registra, sal, `POST /auth/login` con el correo en MAYÚSCULAS → 200; con otra contraseña → 401 y `{ code: 'INVALID_CREDENTIALS' }`.
3. **Origen desconocido.** Tras registrarse, `POST /auth/logout` con `origin: 'https://malo.example'` → 403 `{ code: 'FORBIDDEN_ORIGIN' }`, y la sesión sigue valiendo (`GET /auth/session` → 200).
4. **CORS con credenciales.** `GET /health` con `origin: ORIGIN` → la respuesta trae `access-control-allow-origin: http://localhost:4175` y `access-control-allow-credentials: true`.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix prototype run e2e:servidor -- --project=chromium --reporter=line 2>&1 | tail -20`. Si no existe ese script, mira `prototype/package.json` y usa el que lance `playwright.servidor.config.ts`. **No cambies el código de la app ni del servidor.** Si una prueba falla, déjala fallando y explica por qué.
