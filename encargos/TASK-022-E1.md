# TASK-022 (E1) · Pruebas de la entrada

UN archivo nuevo: `prototype/src/core/entry.test.ts` (vitest; importa de `./entry`). Lee `prototype/src/core/entry.ts`. No lo cambies.
Pruebas de `decideEntry`: sin red con hogar guardado → enter; sin red sin hogar → offline; sin username → account; sin ageBand → account; 0 hogares → setup; 1 hogar → enter aunque `askHousehold` sea true; enlace de invitación con hogares → setup; enlace sin username → account (primero la cuenta); 2 hogares sin elegir → choose; 2 hogares con `chosen` y activo válido → enter con el nombre y rol del servidor (no los guardados); 2 hogares con `askHousehold: false` y activo → enter; activo del que ya no es miembro → choose; 2 hogares con `askHousehold: false` sin activo → choose.
Pruebas de `suggestUsername`: «María José Pérez» → `maria_jose`; «Ana» → `ana`; «Íñigo» → `inigo`; «Jo» → `jo_casa`; «  » → ``; «123 Leo» → `leo`; y que todo resultado no vacío cumple `usernameShape`.
Ejecuta `npm --prefix prototype run test`. Si una prueba falla, descríbelo y no cambies `entry.ts`. Resume en 2 líneas.
