# Publicar la beta en tu servidor

La app es estática: se sube una carpeta y no necesita base de datos ni Node en el servidor. **Requisito: HTTPS.** Sin HTTPS el iPhone no activa el modo sin conexión.

## 1. Preparar el paquete

En `proyecto/prototype`:

```bash
npm run paquete                         # app en la raíz del dominio (https://tudominio.com/)
APP_BASE=/hogar/ npm run paquete        # app en una subcarpeta (https://tudominio.com/hogar/)
```

Genera `organizador-hogar.zip` con el contenido de `dist/`. La ruta de `APP_BASE` debe empezar y terminar en `/` y coincidir con la carpeta del servidor.

## 2. Subirlo

Descomprime el zip en la carpeta pública (la raíz o la subcarpeta elegida). Incluye un `.htaccess` oculto para Apache que:

- no guarda en caché `sw.js`, `registerSW.js`, `index.html` ni `manifest.webmanifest`, para que las versiones nuevas lleguen;
- guarda un año los archivos con huella (`assets/…`), que cambian de nombre en cada versión;
- sirve el manifiesto con su tipo correcto y redirige HTTP a HTTPS.

Si tu servidor es **Nginx**, el equivalente es:

```nginx
location ~ ^/(hogar/)?(sw\.js|registerSW\.js|index\.html|manifest\.webmanifest)$ { add_header Cache-Control "no-cache"; }
location ~ ^/(hogar/)?assets/ { add_header Cache-Control "public, max-age=31536000, immutable"; }
types { application/manifest+json webmanifest; }
```

## 3. Comprobar antes de probar en el iPhone

1. Abre la URL en Safari del Mac: debe verse «Hoy» sin errores.
2. Ajustes de la app → «Versión» muestra la fecha del build que has subido.
3. Sigue el guion de `../reviews/platforms.md`, empezando por el iPhone (Compartir → Añadir a pantalla de inicio).

## 4. Publicar una versión nueva (prueba de actualización)

1. En el iPhone, haz un cambio y déjalo sin enviar (Ajustes muestra «Cambios sin enviar: 1»).
2. Genera otro paquete y súbelo encima, en la misma carpeta.
3. Abre la app: debe aparecer «Nueva versión disponible · Tu cambio sin enviar se conserva». Pulsa «Actualizar».
4. Ajustes muestra la versión nueva y el cambio sigue pendiente. Esto es `AC-18`.

## Si algo falla

- **Se ve sin estilos o en blanco:** recarga forzada (en Safari del Mac, Cmd+Mayús+R). En el iPhone, borra la app de la pantalla de inicio y vuelve a añadirla.
- **No ofrece «Añadir a pantalla de inicio» como app:** comprueba que la URL es `https://` y que `manifest.webmanifest` se descarga.
- **No aparece la versión nueva:** el servidor está guardando en caché `sw.js`; revisa el `.htaccess` o la configuración de Nginx.
