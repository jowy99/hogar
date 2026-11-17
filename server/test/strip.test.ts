import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { stripJpegMetadata } from '../src/attachments/strip.ts';

// Helper: construir un JPEG mínimo con los segmentos deseados.
function jpeg(...segments: Buffer[]): Buffer {
  return Buffer.concat([Buffer.from([0xff, 0xd8]), ...segments, Buffer.from([0xff, 0xd9])]);
}

test('stripJpegMetadata: conserva APP0 y DQT, quita APP1, COM, APP13, corta en FF D9 y elimina basura posterior', () => {
  const app0    = Buffer.from([0xff, 0xe0, 0x00, 0x04, 0xaa, 0xbb]);
  const app1    = Buffer.from([0xff, 0xe1, 0x00, 0x04, 0x11, 0x22]);
  const com     = Buffer.from([0xff, 0xfe, 0x00, 0x04, 0x33, 0x44]);
  const app13   = Buffer.from([0xff, 0xed, 0x00, 0x04, 0x55, 0x66]);
  const dqt     = Buffer.from([0xff, 0xdb, 0x00, 0x04, 0x01, 0x02]);
  const sosData = Buffer.from([0xff, 0xda, 0x00, 0x02, 0x12, 0x34, 0xff, 0x00, 0x56]);
  const basura  = Buffer.from([0xde, 0xad, 0xbe, 0xef]);

  const input = Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    app0, app1, com, app13, dqt, sosData,
    Buffer.from([0xff, 0xd9]),
    basura,
  ]);

  const result = stripJpegMetadata(input);
  assert.ok(result, 'debería devolver un Buffer, no null');

  // Contiene APP0
  assert.ok(result.includes(0xe0), 'debe contener APP0 (0xe0)');
  // Contiene DQT
  assert.ok(result.includes(0xdb), 'debe contener DQT (0xdb)');
  // No contiene APP1
  assert.ok(!result.includes(0xe1), 'no debe contener APP1 (0xe1)');
  // No contiene COM
  assert.ok(!result.includes(0xfe), 'no debe contener COM (0xfe)');
  // No contiene APP13
  assert.ok(!result.includes(0xed), 'no debe contener APP13 (0xed)');
  // Termina exactamente en FF D9
  assert.strictEqual(result[result.length - 2], 0xff, 'debe terminar en FF D9 (byte 2)');
  assert.strictEqual(result[result.length - 1], 0xd9, 'debe terminar en FF D9 (byte 1)');
  // No contiene basura
  assert.ok(!result.includes(0xde), 'no debe contener basura (0xde)');
});

test('stripJpegMetadata: sin FF D9 devuelve null', () => {
  const input = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0xaa, 0xbb, 0xff, 0xda, 0x00, 0x02, 0x12, 0x34]);
  assert.strictEqual(stripJpegMetadata(input), null);
});

test('stripJpegMetadata: no empieza por FF D8 devuelve null', () => {
  const input = Buffer.from([0x00, 0xd8, 0xff, 0xe0]);
  assert.strictEqual(stripJpegMetadata(input), null);
});

test('stripJpegMetadata: FF D0 (RST) dentro de datos comprimidos no corta la imagen', () => {
  // JPEG sin basura posterior: SOS con datos que incluyen FF D0, luego FF D9.
  // FF DA + length(6) + datos: FF D0 + 56 + FF D9
  const input = Buffer.from([
    0xff, 0xd8,                       // SOI
    0xff, 0xe0, 0x00, 0x04, 0xaa, 0xbb, // APP0
    0xff, 0xda, 0x00, 0x06,           // SOS + length
    0x12, 0x34,                       // datos
    0xff, 0xd0,                       // RST0 dentro de datos
    0x56,                             // más datos
    0xff, 0xd9,                       // EOI
  ]);

  const result = stripJpegMetadata(input);
  assert.ok(result, 'debería devolver un Buffer, no null');
  // Termina en FF D9
  assert.strictEqual(result[result.length - 2], 0xff);
  assert.strictEqual(result[result.length - 1], 0xd9);
  // Contiene APP0
  assert.ok(result.includes(0xe0));
});
