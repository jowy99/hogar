import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import {
  hashPassword,
  verifyPassword,
  randomToken,
  sha256Hex,
  generateCode,
  hmacCode,
  safeEqualHex,
  DUMMY_HASH,
} from '../src/auth/crypto.ts';

// ── hashPassword ─────────────────────────────────────────────────────

test('hashPassword: empieza por scrypt$32768$8$1$ y dos llamadas son distintas', async () => {
  const h1 = await hashPassword('una frase larga');
  const h2 = await hashPassword('una frase larga');
  assert.ok(h1.startsWith('scrypt$32768$8$1$'), `hash debe empezar por prefijo, got: ${h1.slice(0, 30)}`);
  assert.ok(h2.startsWith('scrypt$32768$8$1$'));
  assert.notEqual(h1, h2, 'dos hashes con misma contraseña deben diferir por la sal');
});

// ── verifyPassword ───────────────────────────────────────────────────

test('verifyPassword: contraseña correcta → true', async () => {
  const hash = await hashPassword('mi-clave-secreta');
  assert.equal(await verifyPassword('mi-clave-secreta', hash), true);
});

test('verifyPassword: contraseña incorrecta → false', async () => {
  const hash = await hashPassword('mi-clave-secreta');
  assert.equal(await verifyPassword('otra-clave', hash), false);
});

test('verifyPassword: stored = null → false', async () => {
  assert.equal(await verifyPassword('cualquiera', null), false);
});

test('verifyPassword: stored = "basura" → false', async () => {
  assert.equal(await verifyPassword('cualquiera', 'basura'), false);
});

// ── randomToken ──────────────────────────────────────────────────────

test('randomToken: 43 caracteres base64url y dos llamadas distintas', () => {
  const t1 = randomToken();
  const t2 = randomToken();
  assert.equal(t1.length, 43, `longitud esperada 43, got ${t1.length}`);
  assert.ok(/^[A-Za-z0-9_-]+$/.test(t1), 'debe ser base64url puro');
  assert.notEqual(t1, t2);
});

// ── sha256Hex ────────────────────────────────────────────────────────

test('sha256Hex("a") → valor conocido', () => {
  assert.equal(sha256Hex('a'), 'ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb');
});

// ── generateCode ─────────────────────────────────────────────────────

test('generateCode: cumple /\\d{6}$/ en 200 llamadas', () => {
  const re = /^\d{6}$/;
  for (let i = 0; i < 200; i++) {
    assert.ok(re.test(generateCode()), `debe ser 6 dígitos, got: ${generateCode()}`);
  }
});

// ── hmacCode ─────────────────────────────────────────────────────────

test('hmacCode: normaliza email a minúsculas', () => {
  const a = hmacCode('s', 'Ana@Ejemplo.es', '123456');
  const b = hmacCode('s', 'ana@ejemplo.es', '123456');
  assert.equal(a, b, 'debe dar el mismo resultado con email en mayúsculas o minúsculas');
});

test('hmacCode: cambia si cambia el secreto o el código', () => {
  const base = hmacCode('s', 'a@b.com', '111111');
  assert.notEqual(hmacCode('x', 'a@b.com', '111111'), base, 'cambia con otro secreto');
  assert.notEqual(hmacCode('s', 'a@b.com', '222222'), base, 'cambia con otro código');
});

// ── safeEqualHex ─────────────────────────────────────────────────────

test('safeEqualHex: igual → true', () => {
  assert.equal(safeEqualHex('ab', 'ab'), true);
});

test('safeEqualHex: distinto → false', () => {
  assert.equal(safeEqualHex('ab', 'ac'), false);
});

test('safeEqualHex: longitudes distintas → false', () => {
  assert.equal(safeEqualHex('ab', 'abc'), false);
});
