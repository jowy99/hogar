# TASK-003 (C5) · Procedimiento de arranque

Actúas como **agente de backend**. Escribe `README.md` en la raíz del proyecto (español de España). Lee `PROJECT.md` (solo la tabla de documentos), `prototype/package.json` (scripts), `contracts/package.json` (scripts), `prototype/DESPLIEGUE.md` (solo títulos con Grep `^#`) y `scripts/claude-local.sh`. No inventes comandos: usa solo los scripts que existen.

Contenido:
1. Qué es el proyecto en dos frases y estado actual: prototipo PWA (`TASK-001`, pendiente de iPhone real), revisión de privacidad (`TASK-002`, en revisión), contratos y propuesta de stack (`TASK-003`, en curso).
2. Requisitos: Node 24 (comprobado con v24.19.0), npm, macOS para Safari/WebKit; LM Studio solo si se usa `claude-local`.
3. Estructura de carpetas (tabla): documentos raíz, `prototype/`, `contracts/`, `reviews/`, `encargos/`, `scripts/`.
4. Arranque del prototipo: `cd prototype && npm install`, `npm run dev`, `npm run build && npx vite preview --port 4173`, `npm run check`, `npm run e2e` (usa el puerto 4174 y `dist-e2e`), `npm run paquete` (enlaza a `prototype/DESPLIEGUE.md`).
5. Contratos: `cd contracts && npm install`, `npm test`, `npm run types`.
6. Trabajo con `claude-local`: `scripts/claude-local.sh <nombre> encargos/<archivo>.md`; los registros quedan en `encargos/logs/` (no se versionan); al terminar, `lms unload --all`, `lms server stop` y cerrar LM Studio.
7. Forma de trabajar: rama de trabajo, un commit por bloque verificado, registro en `prototype/docs/PROGRESO.md` y estado en `HANDOFF.md` y `project.json`.
