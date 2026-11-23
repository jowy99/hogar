import { openDb } from './db.ts';
import { seed } from './seed.ts';
import { buildApp } from './app.ts';
import { authFromEnv } from './auth/config.ts';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createPusher, generateVapid } from './people/push.ts';
import type { JWK } from 'jose';

/** Clave VAPID: la del entorno o, en local con datos en disco, una propia que se guarda junto a ellos. Sin ninguna, no hay push. */
async function vapid(dataDir: string | undefined): Promise<JWK | null> {
  if (process.env.VAPID_PRIVATE_JWK) return JSON.parse(process.env.VAPID_PRIVATE_JWK) as JWK;
  if (!dataDir) return null;
  const file = join(dataDir, '..', 'vapid.json');
  if (!existsSync(file)) writeFileSync(file, JSON.stringify(await generateVapid()), { mode: 0o600 });
  return JSON.parse(readFileSync(file, 'utf8')) as JWK;
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Arranque en producción pendiente de TASK-010 (base de datos real, sin datos de ejemplo).');
  }

  const host = process.env.HOST ?? '127.0.0.1';
  const loopback = host === '127.0.0.1' || host === 'localhost' || host === '::1';
  if (process.env.ALLOW_TEST_IDENTITY === '1' && !loopback) {
    throw new Error('ALLOW_TEST_IDENTITY solo se admite escuchando en localhost.');
  }

  // DATA_DIR guarda los datos entre arranques; SEED=0 arranca sin los hogares de ejemplo.
  const dataDir = process.env.DATA_DIR || undefined;
  if (dataDir) mkdirSync(dataDir, { recursive: true });
  const db = await openDb({ dataDir });
  if (process.env.SEED !== '0') await seed(db);

  const jwk = await vapid(dataDir);
  const pusher = jwk ? await createPusher({ privateJwk: jwk, subject: process.env.VAPID_SUBJECT ?? 'mailto:avisos@localhost' }) : undefined;
  const app = buildApp({ db, auth: authFromEnv(process.env), pusher });

  const port = parseInt(process.env.PORT ?? '8787', 10);
  await app.listen({ port, host });
  console.log(`Servidor de pruebas en http://${host}:${port} (datos de ejemplo; no publicar)`);
}

main().catch(err => {
  console.error('Fallo al arrancar:', err);
  process.exit(1);
});
