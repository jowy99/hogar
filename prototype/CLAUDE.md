# Prototipo PWA · TASK-001

PWA del organizador del hogar con datos ficticios. Sin servidor real, sin cuentas, sin IA. Lee `docs/BLOQUES.md` y haz SOLO el bloque que te pidan.

## Stack (fijo, no añadas dependencias)
Vite 8 · React 19 · TypeScript estricto · `idb` (IndexedDB) · `vite-plugin-pwa` · Vitest + `fake-indexeddb` · Playwright.

## Estructura (obligatoria)
- `src/core/` — lógica pura en TypeScript. **Prohibido importar React o tocar el DOM.** Solo puede usar `idb`/IndexedDB en `src/core/storage/`. Será reutilizada por una futura app nativa.
  - `core/model.ts` tipos de dominio · `core/operations.ts` operaciones CON-02 · `core/fixtures.ts` datos ficticios
  - `core/storage/` acceso a IndexedDB · `core/sync/` cola y adaptador simulado
- `src/ui/` — componentes React genéricos (estilo iOS). `src/screens/` — pantallas. `src/styles/tokens.css` — tokens.
- Tests unitarios junto al código: `*.test.ts`. E2E en `e2e/`.

## Reglas
- Todo el texto visible en español de España. Datos ficticios: hogar «Hogar Ana», miembros Ana (adulta, admin), Leo (adulto), Nora (menor). Semana del lunes 9 al domingo 15 de noviembre de 2026; «hoy» = miércoles 11.
- IDs: `crypto.randomUUID()`. Fechas de calendario como `YYYY-MM-DD`; horas como `HH:MM`.
- Cada cambio local se guarda **en la misma transacción** que su operación de la cola.
- Nada de `any`. Funciones pequeñas. Sin comentarios obvios.
- Accesibilidad: HTML semántico, `aria-label` en botones de icono, foco visible, objetivos ≥ 44 px, respeta `prefers-reduced-motion`.
- Al terminar un bloque ejecuta `npm run check` (tipos + lint + tests). No des el bloque por terminado si falla. Si no puedes arreglar algo, escríbelo en `docs/PROGRESO.md`.
- Al terminar, añade a `docs/PROGRESO.md`: bloque, archivos creados, comandos ejecutados y su resultado, y lo pendiente.
- No toques archivos fuera de `prototype/` ni hagas commits.
