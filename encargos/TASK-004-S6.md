# TASK-004 (S6) · Informe `reviews/service-sync.md`

Actúas como **agente de backend**. Escribe SOLO `reviews/service-sync.md` (español de España, frases cortas, sin inventar nada que no esté en el código). Lee `server/README.md`, `server/migrations/*.sql`, `server/src/app.ts`, `server/src/access.ts`, `server/src/sync/push.ts`, `server/src/sync/pull.ts` y los nombres de las pruebas (`grep -n "^test(" server/test/*.ts`).

## Secciones
1. **Alcance y estado**: servicio de prueba con identidad ficticia (`x-test-account`, desactivada en producción; DEC-06 pendiente), PGlite en memoria. Estado: «implementado y probado con datos ficticios; sin despliegue».
2. **Rutas**: tabla `Ruta`, `Qué hace`, `Errores` para `/health`, `/me`, `POST /sync/push`, `GET /sync/pull`, `DELETE /households/:householdId/members/:accountId`, `POST /attachments`, `PUT /attachments/:id/content`, `GET /attachments/:id`. Copia los códigos de error reales del código.
3. **Garantías de CON-02**: transacción por operación con recibo, hash de la operación completa, `INVALID_OPERATION_REUSE`, `waiting_dependency` sin recibo, conflicto con `current`, `markPurchased` idempotente, cursor opaco ligado a cuenta y dispositivo, `revoked`/`deleted`, `cursorExpired`.
4. **Permisos (CON-01)**: resume `canSee`/`canWrite` y que toda consulta va limitada por hogar y tipo.
5. **Fotos**: reserva idempotente, firma y tamaño, borrado de segmentos APP1 (ubicación), descarga solo para quien ve la receta.
6. **Matriz de pruebas**: tabla `Caso de la matriz (P-xx o AC)`, `Prueba` (archivo y nombre del test). Solo casos que aparecen de verdad en los tests.
7. **Riesgos y pendientes**: identidad real (DEC-06), copia local de 30 días (Q-16 decidido, falta implementar en cliente), restricciones y gustos (Q-09 decidido, falta modelo de datos), IA local (Q-15, `reviews/ia-local.md`), retención de `changes` (`minRetainedSeq`), fotos en la base de datos (mover a almacenamiento privado en producción).
8. **Entrega**: tarea `TASK-004`, archivos, resultado («59 pruebas en verde con `npm test`»; compruébalo ejecutando `npm test` en `server/`), siguiente responsable (frontend `TASK-005`: adaptador real del cliente).
