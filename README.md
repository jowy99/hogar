# Organizador del hogar

Aplicación para preparar la semana del hogar, organizar tareas, planificar comidas y coordinar la compra. Funciona con una sola persona y al incorporar a otros miembros. Primera distribución: beta web instalable en iPhone, Android, macOS y Windows.

## Estado actual

| Tarea | Descripción | Estado |
| --- | --- | --- |
| `TASK-001` | Prototipo PWA con datos ficticios | Pendiente de iPhone real |
| `TASK-002` | Revisión de privacidad | En revisión |
| `TASK-003` | Contratos y propuesta de stack | En curso |

## Requisitos

- **Node 24** (comprobado con v24.19.0) y **npm**.
- **macOS** para Safari/WebKit (e2e con Playwright).
- **LM Studio** solo si se usa `claude-local`.

## Estructura de carpetas

| Ruta | Contenido |
| --- | --- |
| Raíz | `PROJECT.md`, `SPEC.md`, `ARCHITECTURE.md`, `CONTRACTS.md`, `PLAN.md`, `RELEASE.md`, `VALIDATION.md`, `HANDOFF.md`, `project.json`, `CLAUDE.md` |
| `prototype/` | Código fuente del prototipo PWA (Vite + React + TypeScript) |
| `contracts/` | Esquemas JSON Schema y generación de tipos TypeScript |
| `reviews/` | Informes de revisión |
| `encargos/` | Encargos (TASK-*) y logs de ejecución |
| `scripts/` | Scripts auxiliares |

## Arranque del prototipo

```bash
cd prototype
npm install
npm run dev
```

Abre [http://localhost:5173](http://localhost:5173) en el navegador.

### Con el servidor real en local

```bash
scripts/casa.sh          # app en http://localhost:5174, correos en http://localhost:8787/test/mailbox
scripts/casa.sh limpio   # igual, borrando antes los datos guardados
```

### Construir y previsualizar

```bash
npm run build && npx vite preview --port 4173
```

### Verificación completa (tipos, lint, tests)

```bash
npm run check
```

### Pruebas E2E

```bash
npm run e2e
```

Usa el puerto `4174` y el directorio `dist-e2e` para las pruebas de integración.

### Generar paquete ZIP

```bash
npm run paquete
```

Genera `organizador-hogar.zip` en `prototype/dist/`. Para publicación, consulta [`prototype/DESPLIEGUE.md`](prototype/DESPLIEGUE.md).

## Contratos

```bash
cd contracts
npm install
npm test
npm run types
```

- `npm test` ejecuta la generación de tipos con verificación y el suite de pruebas.
- `npm run types` genera los tipos TypeScript desde los esquemas JSON Schema.

## Trabajo con `claude-local`

Se usa LM Studio para ejecutar modelos locales a través de `claude-local`.

```bash
scripts/claude-local.sh <nombre> encargos/<archivo>.md
```

Los registros de ejecución quedan en `encargos/logs/` (no se versionan). Al terminar:

```bash
~/.lmstudio/bin/lms unload --all
~/.lmstudio/bin/lms server stop
```

Cierra LM Studio.

## Forma de trabajar

1. Trabaja en una rama de git: `feat/<tarea>`.
2. Un commit por bloque verificado.
3. Registra el avance en `prototype/docs/PROGRESO.md`.
4. Actualiza el estado en `HANDOFF.md` y `project.json`.
