# Propuesta de stack técnico

**Versión:** 0.1 · **Fecha:** 12 nov 2026  
**Naturaleza:** propuesta documental — pendiente de prueba en iPhone real. No es una decisión cerrada.

---

## 1. Estado

Se adelanta a petición del usuario. Las tareas TASK-001 (prototipo) y TASK-002 (seguridad) aún no tienen evidencia concluyente en iPhone real; TASK-002 está en revisión. Esta propuesta recoge lo que sabemos hasta ahora y los criterios para confirmar o rectificar.

---

## 2. Evidencia disponible

| Fuente | Qué demuestra | Qué NO demuestra |
|--------|---------------|-------------------|
| Tests unitarios del núcleo (`npm run check`: 84 tests en 9 archivos) | Modelos, operaciones, sincronización simulada y persistencia en `fake-indexeddb` funcionan según lo esperado. | Comportamiento en IndexedDB real de Safari/iOS. |
| Tests E2E con Playwright (Chromium Pixel 7 y WebKit iPhone 15 Pro, 10 pruebas, 5 por navegador) | Persistencia sin red con foto, cola tras recargas con service worker, navegación por teclado y actualización de app. | Comportamiento en Safari real del iPhone 17 Pro (service worker, persistencia, táctil). |
| Fallo real de WebKit encontrado en prototipo | `addPhoto` cerraba la transacción de IndexedDB al leer el Blob dentro de ella; `fake-indexeddb` no lo detectaba. Sirve como lección para la implementación real. | Que no habrá otros fallos específicos de Safari. |
| Paquete de despliegue (`organizador-hogar.zip`) | El build de Vite + Workbox genera `sw.js`, `manifest.webmanifest` y assets precacheados (~280 KB) listos para servir por HTTPS. | Que el servidor del usuario servirá correctamente todos los cabeceras y MIME types. |

---

## 3. Cliente propuesto

**PWA con React 19, TypeScript estricto y Vite 8.**

- **Service worker** con `vite-plugin-pwa` (`generateSW`, Workbox) para interfaz sin red y precache.
- **IndexedDB** a través de `idb` para datos, fotos (acotadas a 20) y cola de operaciones.
- **Núcleo `src/core/`** sin dependencias de React: modelos, operaciones, almacenamiento y sincronización. Diseñado para reutilizarse en una futura app nativa.
- **Camino nativo posterior:**
  - **Capacitor** reutiliza la interfaz web tal cual.
  - **React Native** o **Flutter** exigirían reescribir la interfaz; el núcleo de dominio y contratos seguiría siendo válido.

**Riesgos conocidos:**

- **Política de almacenamiento de WebKit:** Safari móvil puede revocar `navigator.storage.persist()` tras liberar espacio. Las fotos (compresión canvas) y la cola podrían perderse.
- **Cuota de almacenamiento:** no hay API de cuota en Safari iOS; el usuario no recibe avisos de espacio insuficiente.
- **Borrado de datos del navegador:** borrar datos del sitio elimina IndexedDB. La cola y las fotos no se conservan.

---

## 4. Servicio propuesto

Según `ARCHITECTURE.md` (sección «Componentes y datos»):

- **API modular** con base de datos relacional **PostgreSQL**.
- **Autenticación separada** del modelo de roles (cuenta, membresía, hogar, permiso).
- **Recibos de operación** en la misma transacción que sus efectos.
- **Almacenamiento privado** para fotos (bytes en almacenamiento privado, metadatos en la base relacional).
- **Módulos:** cuentas y hogares, agenda y rutinas, recetas y menú, compra, sincronización y propuestas.

**TypeScript en el servidor:**

El servidor puede compartir TypeScript con el cliente reutilizando los esquemas JSON Schema de `contracts/`. La validación de entradas usaría los mismos esquemas (convertidos a validadores TypeScript con herramientas como `@rjsf/core` o `zod-duck`), lo que garantiza que las reglas de dominio son únicas y coherentes entre cliente y servidor. Los fixtures de `contracts/fixtures/` sirven como pruebas compartidas.

**Por decidir:**

| Elemento | Referencia |
|----------|-----------|
| Framework HTTP | por decidir |
| Proveedor de identidad (autenticación) | DEC-06 / Q-08 |
| Alojamiento ( hosting ) | Q-15 |

---

## 5. Contratos (`contracts/`)

**Qué hay:**

- `schemas/` — esquemas JSON Schema 2020-12 para operaciones y entidades de CON-02.
- `fixtures/valid/` y `fixtures/invalid/` — datos de prueba para validar los esquemas.
- `test/schemas.test.js` — tests con `node:test` y Ajv.

**Uso en cliente y servidor:**

1. **Validar entradas en el servidor:** los esquemas validan los `push-request` antes de procesarlos, rechazando con códigos estructurados (`VERSION_MISMATCH`, `ENTITY_NOT_FOUND`, `FORBIDDEN`, etc.).
2. **Generar tipos TypeScript:** herramientas como `typescript-json-schema` o `@mojotech/json-schema-to-typescript` generan los tipos compartidos desde los esquemas.
3. **Fixtures compartidas en pruebas:** los datos de `fixtures/valid/` y `fixtures/invalid/` se usan tanto en el servidor como en las pruebas E2E del cliente para garantizar coherencia.

---

## 6. Alternativas descartadas o aplazadas

| Alternativa | Motivo | Referencia |
|-------------|--------|------------|
| Firestore como única persistencia | La persistencia estándar documentada de Firestore no cubre Windows por sí sola y usa la última escritura en el mismo documento, incompatible con el modelo de operaciones idempotentes y cola local. | DEC-02 |
| Flutter o Tauri ahora | La PWA por enlace permite instalar en iPhone y compartir la beta sin pagar Apple. Flutter y Tauri se evalúan para la fase nativa una vez confirmada la viabilidad de la PWA. | DEC-01 |

---

## 7. Criterios para confirmar el stack

Antes de consolidar el stack, se deben verificar:

1. **`reviews/platforms.md` en iPhone real:** completar los 18 pasos de prueba en iPhone 17 Pro (y Mac/Windows si están disponibles).
2. **Persistencia tras cierre en modo avión:** la app abre sin red, los datos y fotos se mantienen, y la cola sobrevive.
3. **Actualización con cola:** un nuevo build aparece, el usuario actualiza y los cambios pendientes se conservan.
4. **Cuota suficiente para 20 fotos:** comprimir y almacenar 20 fotos en IndexedDB no provoca borrado silencioso.
5. **Si falla cualquier criterio:** reabrir `DEC-01` y evaluar Capacitor o React Native como alternativa.

---

## 8. Entrega

| Elemento | Detalle |
|----------|---------|
| **Tarea** | TASK-003 (C3) — Propuesta de stack |
| **Revisión** | Pendiente de revisión por el equipo |
| **Archivo** | `reviews/stack.md` |
| **Resultado** | Propuesta documental — no es decisión cerrada |
| **Riesgos pendientes** | Prueba en iPhone real (usuario); backend TASK-004; frontend TASK-005 |
| **Siguiente responsable** | Usuario: ejecutar pruebas en iPhone real. Tras confirmación, TASK-004 (backend) y TASK-005 (frontend). |
