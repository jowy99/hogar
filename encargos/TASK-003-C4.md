# TASK-003 (C4) · Tipos TypeScript generados desde los esquemas

Actúas como **agente de backend**. Trabaja SOLO en `contracts/`. Lee `contracts/README.md` y `contracts/package.json`.

1. Añade la dependencia de desarrollo `json-schema-to-typescript` (`npm install -D json-schema-to-typescript` dentro de `contracts/`).
2. Crea `contracts/scripts/generate-types.mjs`: para cada archivo de `contracts/schemas/`, genera con `compileFromFile` (opciones: `cwd` = carpeta de esquemas, `bannerComment` = "// Generado desde contracts/schemas. No editar a mano.", `additionalProperties: false`) un `contracts/types/<nombre>.d.ts`, y un `contracts/types/index.d.ts` que reexporte todos. Si se pasa `--check`, no escribe: compara con lo que hay en disco y termina con código 1 si algo difiere, listando los archivos desactualizados.
3. Scripts en `contracts/package.json`: `"types": "node scripts/generate-types.mjs"`, `"types:check": "node scripts/generate-types.mjs --check"`, y que `"test"` sea `"node scripts/generate-types.mjs --check && node --test"`.
4. Ejecuta `npm run types` y luego `npm test` hasta que pase.
5. En `contracts/README.md` añade una sección «Tipos TypeScript» que explique cómo regenerarlos y que `npm test` falla si los tipos no están al día.
