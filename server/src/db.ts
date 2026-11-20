import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

let client: PGlite | null = null;

export async function openDb({ dataDir }: { dataDir?: string } = {}): Promise<{
  query: (text: string, params?: unknown[]) => Promise<unknown[]>;
  transaction: <T>(fn: (tx: { query: (text: string, params?: unknown[]) => Promise<unknown[]> }) => Promise<T>) => Promise<T>;
  close: () => Promise<void>;
}> {
  client = new PGlite({ dataDir: dataDir ?? undefined });
  await client.waitReady;

  let applied = 0;
  try {
    const existing = await client.query(
      'SELECT version FROM schema_migrations ORDER BY version DESC LIMIT 1'
    );
    const rows = (existing as { rows: { version: number }[] }).rows;
    if (rows.length > 0) {
      applied = rows[0].version;
    }
  } catch {
    // schema_migrations aún no existe — base limpia
  }

  const migrationsDir = join(__dirname, '..', 'migrations');
  const files = readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();

  for (const file of files) {
    const version = parseInt(file.replace('.sql', ''), 10);
    if (version <= applied) continue;
    const sql = readFileSync(join(migrationsDir, file), 'utf8');
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0);
    // Cada migración entera o nada: si falla a mitad, no queda el esquema a medias.
    await client.query('BEGIN');
    try {
      for (const stmt of statements) {
        await client.query(stmt);
      }
      await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [version]);
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw new Error(`Migración ${file} fallida: ${e instanceof Error ? e.message : String(e)}`);
    }
  }

  return {
    query: async (text: string, params?: unknown[]) => {
      const res = await client!.query(text, params);
      return (res as { rows: unknown[] }).rows;
    },
    transaction: async <T>(fn: (tx: { query: (text: string, params?: unknown[]) => Promise<unknown[]> }) => Promise<T>): Promise<T> => {
      await client!.query('BEGIN');
      try {
        const tx = { query: async (text: string, params?: unknown[]) => (await client!.query(text, params) as { rows: unknown[] }).rows };
        const result = await fn(tx);
        await client!.query('COMMIT');
        return result;
      } catch (e) {
        await client!.query('ROLLBACK');
        throw e;
      }
    },
    close: async () => {
      if (client) {
        await client.close();
        client = null;
      }
    }
  };
}

