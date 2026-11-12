import { describe, expect, it } from 'vitest';

import {
  HOGAR_ANA_ID,
  MEMBER_IDS,
  isUuid,
  legacyToUuid,
  remapIds,
} from './ids';

// ── isUuid ────────────────────────────────────────────────────────────────────

describe('isUuid', () => {
  it('devuelve true para UUID válidos', () => {
    expect(isUuid('1a1a1a1a-0000-0000-0000-000000000001')).toBe(true);
    expect(isUuid('a1a1a1a1-0000-0000-0000-000000000001')).toBe(true);
    expect(isUuid('e1e1e1e1-0000-0000-0000-000000000003')).toBe(true);
  });

  it('devuelve false para strings no UUID', () => {
    expect(isUuid('hogar-ana')).toBe(false);
    expect(isUuid('task-lunes-1')).toBe(false);
    expect(isUuid('member-ana')).toBe(false);
    expect(isUuid('')).toBe(false);
    expect(isUuid('not-a-uuid-at-all')).toBe(false);
  });

  it('devuelve false para UUID con formato incorrecto', () => {
    expect(isUuid('1a1a1a1a000000000000000000000001')).toBe(false); // sin guiones
    expect(isUuid('1a1a1a1a-0000-0000-0000-00000000000')).toBe(false); // muy corto
    expect(isUuid('1a1a1a1a-0000-0000-0000-0000000000000')).toBe(false); // muy largo
  });
});

// ── legacyToUuid: determinismo ───────────────────────────────────────────────

describe('legacyToUuid: determinismo', () => {
  it('devuelve el mismo UUID para el mismo input', () => {
    for (let i = 0; i < 10; i++) {
      expect(legacyToUuid('task-lunes-1')).toBe(legacyToUuid('task-lunes-1'));
    }
  });

  it('devuelve el mismo UUID para strings diferentes', () => {
    expect(legacyToUuid('task-lunes-1')).not.toBe(legacyToUuid('task-martes-1'));
    expect(legacyToUuid('member-ana')).not.toBe(legacyToUuid('member-leo'));
  });
});

// ── legacyToUuid: forma UUID válida ──────────────────────────────────────────

describe('legacyToUuid: forma UUID válida', () => {
  it('genera UUID válido para strings arbitrarios', () => {
    const inputs = ['task-lunes-1', 'recipe-gazpacho', 'shop-pan', 'event-cita', 'hogar-ana', 'random-string-123'];
    for (const input of inputs) {
      const result = legacyToUuid(input);
      expect(isUuid(result)).toBe(true);
    }
  });

  it('carácter 13 es siempre 8 (versión)', () => {
    const inputs = ['task-lunes-1', 'recipe-gazpacho', 'shop-pan', 'random'];
    for (const input of inputs) {
      const result = legacyToUuid(input);
      // Dígito hexadecimal 13 = índice 14 del texto (cuenta los guiones)
      expect(result[14]).toBe('8');
    }
  });

  it('carácter 17 es uno de 89ab (variante)', () => {
    const inputs = ['task-lunes-1', 'recipe-gazpacho', 'shop-pan', 'random'];
    for (const input of inputs) {
      const result = legacyToUuid(input);
      // Dígito hexadecimal 17 = índice 19 del texto (cuenta los guiones)
      expect(['8', '9', 'a', 'b'].includes(result[19])).toBe(true);
    }
  });
});

// ── legacyToUuid: miembros y hogar ───────────────────────────────────────────

describe('legacyToUuid: miembros y hogar', () => {
  it('hogar-ana → HOGAR_ANA_ID', () => {
    expect(legacyToUuid('hogar-ana')).toBe(HOGAR_ANA_ID);
  });

  it('member-ana → UUID de Ana', () => {
    expect(legacyToUuid('member-ana')).toBe(MEMBER_IDS['member-ana']);
  });

  it('member-leo → UUID de Leo', () => {
    expect(legacyToUuid('member-leo')).toBe(MEMBER_IDS['member-leo']);
  });

  it('member-nora → UUID de Nora', () => {
    expect(legacyToUuid('member-nora')).toBe(MEMBER_IDS['member-nora']);
  });
});

// ── legacyToUuid: UUID sin cambios ───────────────────────────────────────────

describe('legacyToUuid: UUID sin cambios', () => {
  it('devuelve el mismo UUID si ya es UUID', () => {
    const uuid = '1a1a1a1a-0000-0000-0000-000000000001';
    expect(legacyToUuid(uuid)).toBe(uuid);
  });

  it('no modifica otros UUIDs', () => {
    const uuid = 'a1a1a1a1-0000-0000-0000-000000000001';
    expect(legacyToUuid(uuid)).toBe(uuid);
  });
});

// ── remapIds ──────────────────────────────────────────────────────────────────

describe('remapIds', () => {
  const legacyIds = new Set(['member-ana', 'member-leo', 'hogar-ana', 'task-lunes-1']);

  it('mantiene strings que no están en el conjunto', () => {
    const result = remapIds('member-carla', legacyIds);
    expect(result).toBe('member-carla');
  });

  it('sustituye strings que están en el conjunto', () => {
    const result = remapIds('member-ana', legacyIds);
    expect(result).toBe(MEMBER_IDS['member-ana']);
  });

  it('remappea objetos anidados', () => {
    const input = {
      scopeId: 'hogar-ana',
      assigneeId: 'member-ana',
      nested: {
        ref: 'member-leo',
        keep: 'member-carla',
      },
    };
    const result = remapIds(input, legacyIds);
    expect(result).toEqual({
      scopeId: HOGAR_ANA_ID,
      assigneeId: MEMBER_IDS['member-ana'],
      nested: {
        ref: MEMBER_IDS['member-leo'],
        keep: 'member-carla',
      },
    });
  });

  it('remappea arrays', () => {
    const input = ['member-ana', 'member-leo', 'member-carla'];
    const result = remapIds(input, legacyIds);
    expect(result).toEqual([MEMBER_IDS['member-ana'], MEMBER_IDS['member-leo'], 'member-carla']);
  });

  it('remappea arrays de objetos', () => {
    const input = [
      { id: 'member-ana', assigneeId: 'member-leo' },
      { id: 'member-carla', assigneeId: 'hogar-ana' },
    ];
    const result = remapIds(input, legacyIds);
    expect(result).toEqual([
      { id: MEMBER_IDS['member-ana'], assigneeId: MEMBER_IDS['member-leo'] },
      { id: 'member-carla', assigneeId: HOGAR_ANA_ID },
    ]);
  });

  it('no muta el original', () => {
    const input = { scopeId: 'hogar-ana', ref: 'member-ana' };
    const original = { ...input };
    remapIds(input, legacyIds);
    expect(input).toEqual(original);
  });

  it('maneja valores no string', () => {
    const input = {
      num: 42,
      bool: true,
      nil: null,
      undef: undefined,
      ref: 'member-ana',
    };
    const result = remapIds(input, legacyIds);
    expect(result).toEqual({
      num: 42,
      bool: true,
      nil: null,
      undef: undefined,
      ref: MEMBER_IDS['member-ana'],
    });
  });
});
