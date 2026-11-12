import { openDb } from './db.ts';
import { seed } from './seed.ts';
import { buildApp } from './app.ts';

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Arraque en producción sin proveedor de identidad (DEC-06 pendiente)');
  }

  const db = await openDb();
  await seed(db);

  const app = buildApp({ db });

  const port = parseInt(process.env.PORT ?? '8787', 10);
  await app.listen({ port, host: '0.0.0.0' });
  console.log(`Servidor escuchando en http://localhost:${port}`);
}

main().catch(err => {
  console.error('Fallo al arrancar:', err);
  process.exit(1);
});
