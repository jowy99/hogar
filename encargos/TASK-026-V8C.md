# TASK-026 (V8C) · Acceso: segunda vuelta
FILES: prototype/src/screens/AuthScreen.css prototype/src/screens/AuthScreen.tsx
E2E: teclado|#hoy @ 320
COMMIT: fix(acceso): tarjeta con relleno y marca en su sitio
PATCH:
PRE:

Lee primero `encargos/REGLAS-UI.md` y síguelo. Vistas de captura: login, registro. Archivos: solo los de FILES. Todo funciona: corrige SOLO esta lista, vista en `movil costa claro`, y comprueba `mini` y `pc`.

1. La marca sale dos veces y la de abajo se monta sobre «Entra en tu hogar». Deja una sola: centrada sobre el paisaje, en los 220 px superiores, 32 px.
2. El título, los campos y los botones tocan el borde de la tarjeta: 24 px de relleno a los lados y 32 arriba.
3. La tarjeta debe llegar a los dos bordes de la pantalla (sin verse el fondo a los lados) y hasta abajo, radio superior de 32 px, sin borde lateral.
4. Título de 28 px; 20 px entre campos; etiquetas a 8 px de su campo.
5. «Entrar con un código por correo» mide lo mismo que «Entrar», con borde. Igual con Google.
6. Aviso de demo: una línea discreta, con «Rellenar» como botón con borde.
