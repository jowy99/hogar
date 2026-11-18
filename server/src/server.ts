import { openDb } from './db.ts';
import { seed } from './seed.ts';
import { buildApp } from './app.ts';
import { authFromEnv } from './auth/config.ts';

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Arranque en producción pendiente de TASK-010 (base de datos real, sin datos de ejemplo).');
  }

  const db = await openDb();
  await seed(db);

  const app = buildApp({ db, auth: authFromEnv(process.env) });

  const port = parseInt(process.env.PORT ?? '8787', 10);
  const host = process.env.HOST ?? '127.0.0.1';
  await app.listen({ port, host });
  console.log(`Servidor de pruebas en http://${host}:${port} (datos de ejemplo; no publicar)`);
}

main().catch(err => {
  console.error('Fallo al arrancar:', err);
  process.exit(1);
});
