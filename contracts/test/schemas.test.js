import { describe, it } from 'node:test';
import { equal } from 'node:assert';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const schemasDir = join(root, 'schemas');
const validDir = join(root, 'fixtures', 'valid');
const invalidDir = join(root, 'fixtures', 'invalid');

const ajv = new Ajv2020({ allErrors: true, allowUnionKeys: true });
addFormats(ajv);

// Cargar todos los esquemas usando el nombre del archivo como schemaId
const schemaFiles = await readdir(schemasDir);
for (const sf of schemaFiles) {
  const raw = await readFile(join(schemasDir, sf), 'utf-8');
  const schema = JSON.parse(raw);
  ajv.addSchema(schema, sf);
}

// Mapear prefijo de fixture → nombre de schema
// Ej: pull-response-revoked.json → pull-response.json
// Busca el schema cuyo prefijo (antes del primer guion) coincida
function schemaNameFor(fixtureFile) {
  const prefix = fixtureFile.split('.')[0]; // "pull-response-revoked"
  // Buscar schema cuyo nombre (sin .json) empiece por este prefijo
  for (const sf of schemaFiles) {
    const sfName = sf.replace('.json', ''); // "pull-response"
    if (prefix.startsWith(sfName + '-') || prefix === sfName) {
      return sf;
    }
  }
  return prefix + '.json';
}

describe('JSON Schema fixtures', () => {
  describe('fixtures válidos', async () => {
    const files = await readdir(validDir);
    for (const f of files) {
      it(`valida ${f}`, async () => {
        const raw = await readFile(join(validDir, f), 'utf-8');
        const data = JSON.parse(raw);
        const schemaId = schemaNameFor(f);
        const validate = ajv.getSchema(schemaId);
        equal(!!validate, true, `schema ${schemaId} debe estar registrado`);
        const ok = validate(data);
        equal(ok, true, `${f} debería ser válido`);
      });
    }
  });

  describe('fixtures inválidos', async () => {
    const files = await readdir(invalidDir);
    for (const f of files) {
      it(`rechaza ${f}`, async () => {
        const raw = await readFile(join(invalidDir, f), 'utf-8');
        const data = JSON.parse(raw);
        const schemaId = schemaNameFor(f);
        const validate = ajv.getSchema(schemaId);
        equal(!!validate, true, `schema ${schemaId} debe estar registrado`);
        const ok = validate(data);
        equal(ok, false, `${f} debería ser inválido`);
      });
    }
  });
});
