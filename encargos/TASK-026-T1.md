# TASK-026 (T1) · Tipos del servidor
FILES: server/test/people-routes.test.ts
E2E:
CHECK: server
COMMIT: fix(servidor): tipo de la solicitud en la prueba de rechazo
PATCH:
PRE:

Error: `server/test/people-routes.test.ts(520,58): Property 'id' does not exist on type '{ status: string; }'`.
Único cambio, línea 520: `reqsBody.find((r: { status: string }) => r.id === rid)` pasa a `reqsBody.find((r: { id: string; status: string }) => r.id === rid)`.
No cambies nada más ni ninguna aserción. No puedes ejecutar las pruebas del servidor: las pasa el lanzador. Sin git ni documentos.
Tu respuesta final es un mensaje de 2 líneas y la última debe ser exactamente:
ESTADO: HECHO
