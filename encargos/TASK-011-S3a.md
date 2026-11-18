# TASK-011 (S3a) · Esquemas de las entidades que el servidor aún no valida

Actúas como **agente de contratos**. Crea SOLO estos 5 archivos en `contracts/schemas/` y una prueba:
`task.json`, `calendar-event.json`, `recipe.json`, `shopping-item.json`, `meal-entity.json` y `server/test/entity-schemas.test.ts`.
Lee solo `contracts/schemas/routine.json` (modelo de estilo: `$schema`, `$id`, `additionalProperties: false`), `contracts/schemas/audience.json` (solo su `$id`) y las 20 primeras líneas de `server/src/schemas.ts`. **No toques `meal.json`** (es otro formato, el de las propuestas de IA). **Si una prueba falla, corrige el esquema, nunca la aserción.**

## Qué valida cada esquema
Es el **payload** que la app envía al servidor: sin `id` ni `version` (los quita antes de enviar). Todos con `"type": "object"` y `"additionalProperties": false`. `$id` = `https://organizador.local/schemas/<archivo>`. Fechas `YYYY-MM-DD` con `"format": "date"`; horas `HH:MM` con `"pattern": "^([01][0-9]|2[0-3]):[0-5][0-9]$"`; ids con `"format": "uuid"`. Textos con `minLength: 1` y un `maxLength` razonable (títulos y nombres 200; pasos 2000; motivos 300; unidades 30).

- **task.json** — requeridos: `title` (string), `date` (date), `assigneeId` (uuid), `done` (boolean). Opcionales: `time` (hora), `durationMin` (integer 1-1440).
- **calendar-event.json** — requeridos: `title`, `date`, `start` (hora), `end` (hora), `ownerId` (uuid), `audience` (`{ "$ref": "audience.json" }`).
- **recipe.json** — requeridos: `name`, `servings` (integer 1-100), `minutes` (integer 0-1440), `ingredients` (array, máx. 200, de objetos `{ name: string 1-200, qty: number ≥ 0, unit: string 0-30 }` sin propiedades extra, los tres requeridos), `steps` (array de string 1-2000, máx. 100), `photoIds` (array de uuid, máx. 20, únicos).
- **shopping-item.json** — requeridos: `name`, `qty` (number ≥ 0), `unit` (string 0-30), `purchased` (boolean), `source` (`"manual"` | `"menu"`). Opcional: `review` (string 1-300).
- **meal-entity.json** — requeridos: `date`, `slot` (`"comida"` | `"cena"`), `title`, `servings` (integer 1-100). Opcionales: `recipeId` (uuid), `kind` (`"cocinar"` | `"sobras"` | `"fuera"`), `dessertRecipeId` (uuid), `attendees` (array de uuid, únicos, máx. 50).

## Prueba `server/test/entity-schemas.test.ts`
```ts
import { test } from 'node:test'
import * as assert from 'node:assert/strict'
import { validator } from '../src/schemas.ts'
```
Para cada esquema, una prueba con: un ejemplo válido completo (pasa), un ejemplo válido mínimo (solo requeridos; pasa), uno con una propiedad extra `hacked: true` (falla), uno sin un campo requerido (falla) y uno con un tipo incorrecto (falla). Además:
- `task`: `time: '25:00'` falla; `durationMin: 0` falla.
- `calendar-event`: `audience` sin `excluded` falla (el esquema de audiencia lo exige).
- `recipe`: un ingrediente con `qty: -1` falla; 21 `photoIds` falla.
- `shopping-item`: `source: 'ia'` falla.
- `meal-entity`: `slot: 'desayuno'` falla.
Usa uuid de ejemplo como `'a1a1a1a1-0000-0000-0000-000000000001'`.

Si `validator('task.json')` no encuentra el esquema, mira en `server/src/schemas.ts` cómo se cargan (lee solo ese archivo) y explica en tu respuesta qué falta; **no cambies `schemas.ts`**.

Comprueba desde la raíz (no uses `npx` ni `cd`): `npm --prefix server test 2>&1 | tail -30` y `npm --prefix server run typecheck 2>&1 | tail -10`.
