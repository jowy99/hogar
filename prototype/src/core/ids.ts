/** Identificadores UUID y utilidades de migración. */

// ── Constantes ────────────────────────────────────────────────────────────────

/** Hogar Ana: mismo UUID que el servidor. */
export const HOGAR_ANA_ID = '1a1a1a1a-0000-0000-0000-000000000001';

/** Mapeo de identificadores legibles de miembros a UUID del servidor. */
export const MEMBER_IDS: Record<string, string> = {
  'member-ana': 'a1a1a1a1-0000-0000-0000-000000000001',
  'member-leo': 'e1e1e1e1-0000-0000-0000-000000000003',
  'member-nora': 'e1e1e1e1-0000-0000-0000-000000000004',
};

// ── Utilidades ────────────────────────────────────────────────────────────────

/** Comprueba si una cadena tiene formato UUID válido. */
export function isUuid(s: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
}

/**
 * Convierte un identificador legible a su UUID.
 *
 * - Si ya es UUID → lo devuelve igual.
 * - Si es `'hogar-ana'` → `HOGAR_ANA_ID`.
 * - Si está en `MEMBER_IDS` → ese valor.
 * - Si no, genera un UUID versión 8 determinista a partir de un hash FNV-1a
 *   de 128 bits (cuatro FNV-1a de 32 bits con semillas distintas).
 *
 * Es síncrona y determinista para poder usarse dentro del `upgrade` de
 * IndexedDB.
 */
export function legacyToUuid(id: string): string {
  // Ya es UUID → devolverlo sin cambios
  if (isUuid(id)) return id;

  // Hogar Ana
  if (id === 'hogar-ana') return HOGAR_ANA_ID;

  // Miembros conocidos
  if (id in MEMBER_IDS) return MEMBER_IDS[id];

  // Generar UUID versión 8 a partir de hash FNV-1a
  const hash = fnv1a128(id);
  return formatVersion8Uuid(hash);
}

// ── FNV-1a 128-bit ──────────────────────────────────────────────────────────

/**
 * FNV-1a 128-bit: cuatro Hash de 32 bits con semillas distintas.
 * Devuelve un array de 4 `number` (unsigned 32-bit).
 */
function fnv1a128(input: string): [number, number, number, number] {
  const offsets = [0x811c9dc5, 0x00000001, 0x00000002, 0x00000003];
  const primes = [0x01000193, 0x01000193, 0x01000193, 0x01000193];

  const hashes: number[] = [];
  for (let h = 0; h < 4; h++) {
    let hash = offsets[h] >>> 0; // unsigned 32-bit
    for (let i = 0; i < input.length; i++) {
      // XOR con byte
      hash = (hash ^ input.charCodeAt(i)) >>> 0;
      // Multiply FNV
      hash = (hash * primes[h]) >>> 0;
    }
    hashes.push(hash);
  }
  return [hashes[0], hashes[1], hashes[2], hashes[3] >>> 0];
}

/**
 * Formatea 128 bits como UUID versión 8: xxxxxxxx-xxxx-8xxx-[89ab]xxx-xxxxxxxxxxxx.
 */
function formatVersion8Uuid(words: [number, number, number, number]): string {
  const hex = words.map((w) => (w >>> 0).toString(16).padStart(8, '0')).join('').split('');
  hex[12] = '8';
  hex[16] = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  const h = hex.join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

/**
 * Copia profunda que sustituye por `legacyToUuid` cualquier string que
 * esté en `ids`.
 */
export function remapIds<T>(value: T, ids: Set<string>): T {
  return _remap(value, ids) as T;
}

function _remap(value: unknown, ids: Set<string>): unknown {
  if (typeof value === 'string' && ids.has(value)) {
    return legacyToUuid(value);
  }
  if (Array.isArray(value)) {
    return value.map((item) => _remap(item, ids));
  }
  // Solo objetos planos: un Blob, una fecha u otra instancia se conservan tal cual.
  if (isPlainObject(value)) {
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>)) {
      result[key] = _remap((value as Record<string, unknown>)[key], ids);
    }
    return result;
  }
  return value;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
