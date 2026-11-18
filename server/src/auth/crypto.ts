import * as crypto from 'node:crypto';

// ── Parámetros scrypt ────────────────────────────────────────────────
const N = 32768;
const R = 8;
const P = 1;
const MAXMEM = 64 * 1024 * 1024;
const KEYLEN = 64;
const SALT_LEN = 16;

// ── Helpers de formato ───────────────────────────────────────────────
const SCRYPT_RE = /^scrypt\$(\d+)\$(\d+)\$(\d+)\$([A-Za-z0-9_-]+)\$([A-Za-z0-9_-]+)$/;

interface ScryptParts {
  n: number;
  r: number;
  p: number;
  salt: Buffer;
  key: Buffer;
}

function parseScrypt(stored: string): ScryptParts | null {
  const m = stored.match(SCRYPT_RE);
  if (!m) return null;
  const [, nStr, rStr, pStr, saltB64, keyB64] = m;
  const salt = Buffer.from(saltB64, 'base64url');
  const key = Buffer.from(keyB64, 'base64url');
  const n = Number(nStr), r = Number(rStr), p = Number(pStr);
  // Tope a los parámetros leídos del hash: un valor manipulado no puede disparar el coste del cálculo.
  if (n > 2 ** 17 || r > 16 || p > 4 || key.length !== KEYLEN || salt.length < SALT_LEN) return null;
  return { n, r, p, salt, key };
}

function formatScrypt(n: number, r: number, p: number, salt: Buffer, key: Buffer): string {
  return `scrypt$${n}$${r}$${p}$${salt.toString('base64url')}$${key.toString('base64url')}`;
}

// ── Funciones públicas ───────────────────────────────────────────────

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(SALT_LEN);
  return new Promise<string>((resolve, reject) => {
    crypto.scrypt(password, salt, KEYLEN, { N, r: R, p: P, maxmem: MAXMEM }, (err: Error | null, derived: Buffer) => {
      if (err) reject(err);
      else resolve(formatScrypt(N, R, P, salt, derived));
    });
  });
}

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  if (stored == null) {
    // Tardar lo mismo que un hash real para evitar side-channel
    await hashPassword(password);
    return false;
  }

  const parts = parseScrypt(stored);
  if (!parts) {
    await hashPassword(password);
    return false;
  }

  const derived = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(password, parts.salt, KEYLEN, { N: parts.n, r: parts.r, p: parts.p, maxmem: MAXMEM }, (err: Error | null, buf: Buffer) => {
      if (err) reject(err);
      else resolve(buf);
    });
  });

  return safeEqualHex(derived.toString('base64url'), parts.key.toString('base64url'));
}

export const DUMMY_HASH: string = buildDummyHashSync();

function buildDummyHashSync(): string {
  // Usar crypto.scryptSync para el módulo (se ejecuta una vez al cargar)
  const salt = crypto.randomBytes(SALT_LEN);
  const derived = crypto.scryptSync('dummy-' + crypto.randomUUID(), salt, KEYLEN, { N, r: R, p: P, maxmem: MAXMEM });
  return formatScrypt(N, R, P, salt, derived);
}

export function randomToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function generateCode(): string {
  const code = crypto.randomInt(0, 1_000_000);
  return code.toString().padStart(6, '0');
}

export function hmacCode(secret: string, email: string, code: string): string {
  const payload = `${email.toLowerCase()}:${code}`;
  return crypto.createHmac('sha256', secret).update(payload, 'utf8').digest('hex');
}

export function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  return crypto.timingSafeEqual(bufA, bufB);
}
