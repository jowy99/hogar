# TASK-026 (V8B) · Acceso y registro en móvil
FILES: prototype/src/screens/AuthScreen.css prototype/src/screens/AuthScreen.tsx
E2E: teclado|#hoy @ 320
COMMIT: style(acceso): acceso y registro en móvil
PATCH: V8
PRE: 

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: login, registro. Archivos: solo los de FILES.

Ya hay un intento anterior aplicado en el árbol: no empieces de cero. Compara con «Cómo debe quedar», arregla lo que falle y completa lo que falte.

Cómo debe quedar (`AuthLayout`):
En móvil: el paisaje o color ocupa los 220 px superiores, con la marca centrada y más grande (32 px); la tarjeta sube 24 px sobre él, con radio superior de 32 px y llega hasta abajo del todo, sin verse el fondo a los lados. Título de 28 px, campos de 56 px con etiqueta arriba, 20 px entre campos, botón principal de 56 px. El aviso de demo, más discreto: una línea con «Rellenar» como botón con borde. Google y «código por correo», del mismo tamaño y con borde. Todo debe caber sin desplazar en 390x844. Revisa también `citrico` y `cobalto`, claro y oscuro.

## Pista
Se agotó el contexto por abrir 12 imágenes. Trabaja así: edita el CSS, captura `login movil costa claro` y `registro mini citrico oscuro`, abre solo esas dos, corrige una vez y termina con `ESTADO: HECHO`.
