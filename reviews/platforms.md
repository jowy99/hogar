# Guion de pruebas en dispositivos

**Proyecto:** Organizador del hogar (PWA) · **Build:** 0.0.0 (2026-11-11) · **Bloque:** B10

## Dispositivos de prueba

| Destino | Dispositivo | SO · Navegador | Versión app |
|---------|-------------|----------------|-------------|
| iPhone | iPhone 17 Pro | iOS 27.1.2 · Safari | 0.0.0 · no comprobado |
| Mac | Mac del usuario (modelo por confirmar) | macOS y Safari por confirmar | 0.0.0 · no comprobado |
| Windows | PC con Windows 11 | Edge (versión por confirmar) | 0.0.0 · no comprobado |
| Android | Opcional (dispositivo por confirmar) | Chrome (versión por confirmar) | 0.0.0 · no comprobado |

> **Nota sobre iOS:** La versión de iOS 27.1.2 es un dato proporcionado por el usuario; se debe confirmar en *Ajustes · General · Información* del dispositivo antes de cualquier prueba real.

## Pasos de prueba (repetir por cada destino)

1. Abrir el enlace de la app en el navegador.
2. Instalar la PWA:
   - iPhone: compartir · «Añadir a la pantalla de inicio».
   - Mac/Windows: barra de dirección · icono de instalación · «Instalar».
3. Abrir la app desde el icono (no desde el navegador).
4. Ir a la pestaña **Hoy**, marcar una tarea como hecha.
5. Ir a **Recetas**, abrir una receta, pulsar «Añadir foto» y seleccionar una imagen.
6. Ir a **Ajustes** y comprobar que aparece «1 cambio sin enviar».
7. Cerrar la app por completo (swipe-up desde la parte inferior en iPhone, cerrar ventana en Mac/Windows).
8. Activar el modo avión.
9. Reabrir la app desde el icono.
10. Ir a **Hoy** y verificar que la tarea sigue marcada y la foto se ve.
11. Ir a **Ajustes** y verificar que sigue mostrando cambios sin enviar.
12. Desactivar el modo avión.
13. Ir a **Ajustes** y pulsar «Sincronizar ahora».
14. Verificar que los cambios se envían (texto «Ninguno» en «Cambios sin enviar»).
15. Publicar una nueva versión de la app con un cambio visible (p. ej., texto en la cabecera de Hoy).
16. Recargar la página en el navegador; comprobar que aparece un aviso de «Actualizar app» en Ajustes.
17. Pulsar «Actualizar app» y verificar que se recarga la versión nueva.
18. Recorrer la pantalla **Hoy** con la tecla Tab (o el dedo en iPhone), marcar una tarea con Espacio (o toque), abrir y cerrar el sheet con Escape (o el botón ✕).

## Resultados

| Paso | iPhone 17 Pro | Mac + Safari | Windows 11 + Edge | Android + Chrome |
|------|---------------|--------------|-------------------|------------------|
| 1-2  | no comprobado | no comprobado | no comprobado | no comprobado |
| 3    | no comprobado | no comprobado | no comprobado | no comprobado |
| 4    | no comprobado | no comprobado | no comprobado | no comprobado |
| 5    | no comprobado | no comprobado | no comprobado | no comprobado |
| 6    | no comprobado | no comprobado | no comprobado | no comprobado |
| 7    | no comprobado | no comprobado | no comprobado | no comprobado |
| 8-11 | no comprobado | no comprobado | no comprobado | no comprobado |
| 12-14| no comprobado | no comprobado | no comprobado | no comprobado |
| 15-17| no comprobado | no comprobado | no comprobado | no comprobado |
| 18   | no comprobado | no comprobado | no comprobado | no comprobado |

## Comprobado en simulación

Los siguientes escenarios se ejecutaron con Playwright y **no sustituyen** a la prueba en dispositivo real. Los navegadores simulados pueden diferir en comportamiento de service worker, almacenamiento persistente, interacción táctil y rendimiento gráfico.

| Escenario | Motor | Resultado |
|-----------|-------|-----------|
| Persistencia sin red con foto (marcar tarea, añadir foto, desconectar, recargar, verificar, reconectar, sincronizar) | WebKit iPhone 15 Pro (393 × 852) | ✅ 12 assertions OK |
| Persistencia sin red con foto (mismo flujo) | Chromium Pixel 7 (412 × 892) | ✅ 12 assertions OK |
| La cola sobrevive a recargas con service worker (crear tarea, esperar SW, recargar dos veces, verificar que la tarea persiste y la cola sigue activa) | WebKit iPhone 15 Pro (393 × 852) | ✅ 7 assertions OK |
| La cola sobrevive a recargas con service worker (mismo flujo) | Chromium Pixel 7 (412 × 892) | ✅ 7 assertions OK |
| Navegación por teclado (Tab → fila, foco en círculo, toggle con Espacio, menú contextual con clic derecho, sheet con Enter, cierre con Escape y clic en overlay) | Chromium Pixel 7 (412 × 892) | ✅ 10 assertions OK |
| Actualización con cambios sin enviar: se publica un build nuevo en la misma URL, aparece «Nueva versión disponible», se actualiza y el cambio sigue pendiente (AC-18) | Chromium Pixel 7 y WebKit iPhone 15 Pro | ✅ |

**Limitaciones de la simulación:**

- El teclado simulado no reproduce interacción táctil real (deslizar para marcar, pulsación larga, arrastrar sheet).
- El service worker en Playwright se ejecuta sobre Chromium/WebKit headless; el comportamiento de caché y actualización puede diferir en Safari real del iPhone.
- El almacenamiento persistente (`navigator.storage.persist()`) se comporta de forma distinta en Safari móvil real (puede revocar la persistencia tras liberar espacio).
- La compresión de fotos con canvas puede variar en rendimiento y calidad entre motores.
- Los safe-area-inset y la notch del iPhone 17 Pro real pueden no replicarse con exactitud en el viewport simulado del iPhone 15 Pro.

## Cómo servir la app por HTTPS

Instrucciones completas, paquete listo para subir y configuración del servidor: [`prototype/DESPLIEGUE.md`](../prototype/DESPLIEGUE.md).

La PWA requiere HTTPS para que el service worker se registre y las funciones offline funcionen.

1. **Construir la app:**
   ```bash
   cd prototype
   npm run build
   ```
   Esto genera el directorio `dist/` con `index.html`, `manifest.webmanifest`, `sw.js` y los módulos JavaScript.

2. **Subir `dist/` al servidor del usuario:**
   - Copiar todo el contenido de `dist/` al raíz (o a un subdirectorio) del servidor web del usuario.
   - El servidor debe servir los archivos con HTTPS y los cabeceres `Content-Type` correctos:
     - `.webmanifest` → `application/manifest+json`
     - `.js` → `application/javascript`
     - `.svg` → `image/svg+xml`
     - `.png` → `image/png`
   - El servidor debe habilitar `Cache-Control` para los archivos con hash en el nombre (p. ej., `public/`, `assets/`) con un valor largo (`max-age=31536000; immutable`) y servir `index.html` y `sw.js` sin cachear (`Cache-Control: no-cache`).

3. **Verificar el registro del service worker:**
   - Abrir `https://<dominio-del-usuario>/` en Safari (iPhone o Mac).
   - En Mac: herramientas de desarrollo · Application · Service Workers. Debe aparecer «organizador» activo.
   - En iPhone: no hay herramientas de desarrollo nativas; se puede verificar indirectamente activando el modo avión y recargando — si la app sigue funcionando, el SW está registrado.

## Actualizaciones en el iPhone

Las actualizaciones de la PWA se prueban publicando un nuevo build en la misma URL:

1. Hacer un cambio visible en el código (p. ej., modificar un texto en `HoyScreen.tsx`).
2. Ejecutar `npm run build` para generar un nuevo `dist/` con los assets recompilados.
3. Subir el nuevo `dist/` al servidor (sobrescribiendo los archivos anteriores).
4. En el iPhone, abrir la app en Safari y forzar una recarga (actualizar página o cerrar y reabrir).
5. La PWA detectará el nuevo `sw.js` y llamará al callback `onUpdateAvailable` (mostrado en Ajustes como «Actualizar app»).
6. Pulsar «Actualizar app» para que la nueva versión se active en la siguiente carga.

**Importante:** la cola de operaciones (IndexedDB) no se borra al actualizar la PWA, por lo que los cambios locales del usuario sobreviven a la actualización.
