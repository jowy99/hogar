import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import type { ValidateFunction } from 'ajv'

interface AjvLike {
  addSchema(schema: object): unknown
  getSchema(id: string): ValidateFunction | undefined
}

// Ajv se publica como CommonJS: se carga con require para no depender de la interoperabilidad ESM.
const require = createRequire(import.meta.url)
const Ajv2020 = require('ajv/dist/2020.js') as new (opts: object) => AjvLike
const addFormats = require('ajv-formats') as (ajv: AjvLike) => unknown

const SCHEMAS_DIR = join(import.meta.dirname, '..', '..', 'contracts', 'schemas')
const BASE = 'https://organizador.local/schemas/'

const ajv = new Ajv2020({ allErrors: true })
addFormats(ajv)
for (const file of readdirSync(SCHEMAS_DIR)) {
  ajv.addSchema(JSON.parse(readFileSync(join(SCHEMAS_DIR, file), 'utf8')))
}

/** Validador de un esquema de contracts/schemas por su nombre de archivo, p. ej. «push-request.json». */
export function validator(name: string): ValidateFunction {
  const v = ajv.getSchema(BASE + name)
  if (!v) throw new Error(`Esquema no encontrado: ${name}`)
  return v
}

export const validatePushRequest = validator('push-request.json')
export const validatePushResponse = validator('push-response.json')
export const validatePullResponse = validator('pull-response.json')
