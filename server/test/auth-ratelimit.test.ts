import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { createLimiter, LIMITS } from '../src/auth/rateLimit.ts';

test('createLimiter: tres hit permitidos, el cuarto no, con retryAfterSec 1', () => {
  let t = 0;
  const lim = createLimiter({ max: 3, windowMs: 1000, now: () => t });

  assert.deepStrictEqual(lim.hit('a'), { allowed: true });
  t = 1;
  assert.deepStrictEqual(lim.hit('a'), { allowed: true });
  t = 2;
  assert.deepStrictEqual(lim.hit('a'), { allowed: true });
  t = 3;
  const r = lim.hit('a');
  assert.deepStrictEqual(r, { allowed: false, retryAfterSec: 1 });
});

test('createLimiter: avanzar 1001 ms vuelve a permitir', () => {
  let t = 0;
  const lim = createLimiter({ max: 3, windowMs: 1000, now: () => t });

  lim.hit('a'); // t=0
  t = 1001;
  assert.deepStrictEqual(lim.hit('a'), { allowed: true });
});

test('createLimiter: ventana deslizante — t=0, 400, 800; en t=1001 se permite (t=0 caducó), en t=1002 no', () => {
  let t = 0;
  const lim = createLimiter({ max: 3, windowMs: 1000, now: () => t });

  lim.hit('a'); // t=0
  t = 400;
  lim.hit('a'); // t=400
  t = 800;
  lim.hit('a'); // t=800

  // t=1001: el de t=0 caducó (1001 - 1000 = 1 > 0), quedan t=400 y t=800
  t = 1001;
  assert.deepStrictEqual(lim.hit('a'), { allowed: true });

  // t=1002: quedan t=400, 800, 1001 — ya son 3, no permite
  t = 1002;
  const r = lim.hit('a');
  assert.deepStrictEqual(r, { allowed: false, retryAfterSec: 1 });
});

test('createLimiter: reset deja empezar de cero', () => {
  let t = 0;
  const lim = createLimiter({ max: 2, windowMs: 1000, now: () => t });

  lim.hit('a');
  lim.hit('a');
  assert.deepStrictEqual(lim.hit('a'), { allowed: false, retryAfterSec: 1 });

  lim.reset('a');
  assert.deepStrictEqual(lim.hit('a'), { allowed: true });
});

test('createLimiter: claves distintas no se afectan', () => {
  let t = 0;
  const lim = createLimiter({ max: 1, windowMs: 1000, now: () => t });

  lim.hit('x');
  assert.deepStrictEqual(lim.hit('x'), { allowed: false, retryAfterSec: 1 });
  // 'y' no debería verse afectada
  assert.deepStrictEqual(lim.hit('y'), { allowed: true });
});

test('LIMITS.loginPerEmail.windowMs === 15 * 60 * 1000', () => {
  assert.strictEqual(LIMITS.loginPerEmail.windowMs, 15 * 60 * 1000);
});

test('LIMITS: valores completos correctos', () => {
  assert.strictEqual(LIMITS.loginPerEmail.max, 5);
  assert.strictEqual(LIMITS.loginPerIp.max, 20);
  assert.strictEqual(LIMITS.codePerEmail.max, 3);
  assert.strictEqual(LIMITS.loginPerIp.windowMs, 15 * 60 * 1000);
  assert.strictEqual(LIMITS.codePerEmail.windowMs, 10 * 60 * 1000);
});
