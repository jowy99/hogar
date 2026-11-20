import { describe, it, expect } from 'vitest';
import {
  canSeeEvent,
  fromLegacyAudience,
  describeAudience,
  type Audience,
  type Viewer,
  type AudienceMember,
} from './audience';

// ── Datos ficticios ───────────────────────────────────────────────────────────

const ana: Viewer = { accountId: 'a1', role: 'admin' };
const leo: Viewer = { accountId: 'e3', role: 'adult' };
const nora: Viewer = { accountId: 'e4', role: 'minor' };

const members: AudienceMember[] = [
  { id: 'a1', name: 'Ana', role: 'admin' },
  { id: 'e3', name: 'Leo', role: 'adult' },
  { id: 'e4', name: 'Nora', role: 'minor' },
  { id: 'c1', name: 'Carmen', role: 'adult' },
  { id: 'd1', name: 'Diego', role: 'adult' },
];

// ── canSeeEvent ───────────────────────────────────────────────────────────────

describe('canSeeEvent', () => {
  it('propietario ve su evento', () => {
    const audience: Audience = {
      household: false, roles: [], accounts: [], excluded: [], onlyMe: false,
    };
    expect(canSeeEvent(ana, 'a1', audience)).toBe(true);
  });

  it('propietaria excluida sigue viendo su propio evento', () => {
    const audience: Audience = {
      household: false, roles: [], accounts: [], excluded: ['a1'], onlyMe: false,
    };
    expect(canSeeEvent(ana, 'a1', audience)).toBe(true);
  });

  it('excluido no ve el evento', () => {
    const audience: Audience = {
      household: false, roles: [], accounts: [], excluded: ['e3'], onlyMe: false,
    };
    expect(canSeeEvent(leo, 'a1', audience)).toBe(false);
    expect(canSeeEvent(ana, 'a1', audience)).toBe(true);
  });

  it('onlyMe oculta a todos menos al propietario', () => {
    const audience: Audience = {
      household: false, roles: [], accounts: [], excluded: [], onlyMe: true,
    };
    expect(canSeeEvent(ana, 'a1', audience)).toBe(true);
    expect(canSeeEvent(leo, 'a1', audience)).toBe(false);
    expect(canSeeEvent(nora, 'a1', audience)).toBe(false);
  });

  it('household permite a todos', () => {
    const audience: Audience = {
      household: true, roles: [], accounts: [], excluded: [], onlyMe: false,
    };
    expect(canSeeEvent(ana, 'a1', audience)).toBe(true);
    expect(canSeeEvent(leo, 'a1', audience)).toBe(true);
    expect(canSeeEvent(nora, 'a1', audience)).toBe(true);
  });

  it('accounts permite solo a los listados', () => {
    const audience: Audience = {
      household: false, roles: [], accounts: ['e3'], excluded: [], onlyMe: false,
    };
    expect(canSeeEvent(leo, 'a1', audience)).toBe(true);
    expect(canSeeEvent(nora, 'a1', audience)).toBe(false);
  });

  it('roles permite por rol', () => {
    const audience: Audience = {
      household: false, roles: ['adult'], accounts: [], excluded: [], onlyMe: false,
    };
    expect(canSeeEvent(leo, 'a1', audience)).toBe(true);
    expect(canSeeEvent(nora, 'a1', audience)).toBe(false);
  });

  it('no autorizado no ve', () => {
    const audience: Audience = {
      household: false, roles: ['minor'], accounts: [], excluded: [], onlyMe: false,
    };
    expect(canSeeEvent(leo, 'a1', audience)).toBe(false);
    expect(canSeeEvent(nora, 'a1', audience)).toBe(true);
  });

  // AC-11: roles ['adult','admin'] con excluded [Leo]
  it('AC-11: roles adult+admin con excluded Leo → Ana sí, Leo no, Nora no', () => {
    const audience: Audience = {
      household: false, roles: ['adult', 'admin'], accounts: [], excluded: ['e3'], onlyMe: false,
    };
    expect(canSeeEvent(ana, 'a1', audience)).toBe(true);
    expect(canSeeEvent(leo, 'a1', audience)).toBe(false);
    expect(canSeeEvent(nora, 'a1', audience)).toBe(false);
  });
});

// ── fromLegacyAudience ────────────────────────────────────────────────────────

describe('fromLegacyAudience', () => {
  it('lista vacía usa ownerFallback', () => {
    const { ownerId, audience } = fromLegacyAudience([], 'a1');
    expect(ownerId).toBe('a1');
    expect(audience).toEqual({
      household: false, roles: [], accounts: [], excluded: [], onlyMe: false,
    });
  });

  it('un solo id → onlyMe', () => {
    const { ownerId, audience } = fromLegacyAudience(['a1'], 'e3');
    expect(ownerId).toBe('a1');
    expect(audience.onlyMe).toBe(true);
    expect(audience.accounts).toEqual([]);
  });

  it('varios ids → accounts con todos menos el propietario', () => {
    const { ownerId, audience } = fromLegacyAudience(['a1', 'e3', 'e4'], 'a1');
    expect(ownerId).toBe('a1');
    expect(audience.accounts).toEqual(['e3', 'e4']);
    expect(audience.onlyMe).toBe(false);
    expect(audience.household).toBe(false);
  });
});

// ── describeAudience ──────────────────────────────────────────────────────────

describe('describeAudience', () => {
  it('onlyMe con viewer = propietario → Solo yo', () => {
    const audience: Audience = {
      household: false, roles: [], accounts: [], excluded: [], onlyMe: true,
    };
    expect(describeAudience(audience, 'a1', members, 'a1')).toBe('Solo yo');
  });

  it('onlyMe con viewer distinto → Solo nombre', () => {
    const audience: Audience = {
      household: false, roles: [], accounts: [], excluded: [], onlyMe: true,
    };
    expect(describeAudience(audience, 'a1', members, 'e3')).toBe('Solo Ana');
  });

  it('household sin excluidos → Todo el hogar', () => {
    const audience: Audience = {
      household: true, roles: [], accounts: [], excluded: [], onlyMe: false,
    };
    expect(describeAudience(audience, 'a1', members, 'a1')).toBe('Todo el hogar');
  });

  it('household con excluidos → Todo el hogar menos …', () => {
    const audience: Audience = {
      household: true, roles: [], accounts: [], excluded: ['e3'], onlyMe: false,
    };
    expect(describeAudience(audience, 'a1', members, 'a1')).toBe('Todo el hogar menos Leo');
  });

  it('household con dos excluidos', () => {
    const audience: Audience = {
      household: true, roles: [], accounts: [], excluded: ['e3', 'e4'], onlyMe: false,
    };
    expect(describeAudience(audience, 'a1', members, 'a1')).toBe('Todo el hogar menos Leo y Nora');
  });

  it('roles adult+admin → Adultos', () => {
    const audience: Audience = {
      household: false, roles: ['admin', 'adult'], accounts: [], excluded: [], onlyMe: false,
    };
    expect(describeAudience(audience, 'a1', members, 'a1')).toBe('Adultos');
  });

  it('roles minor → Menores', () => {
    const audience: Audience = {
      household: false, roles: ['minor'], accounts: [], excluded: [], onlyMe: false,
    };
    expect(describeAudience(audience, 'a1', members, 'a1')).toBe('Menores');
  });

  it('roles con excluidos → rol menos nombres', () => {
    const audience: Audience = {
      household: false, roles: ['adult', 'admin'], accounts: [], excluded: ['e3'], onlyMe: false,
    };
    expect(describeAudience(audience, 'a1', members, 'a1')).toBe('Adultos menos Leo');
  });

  it('accounts → nombres unidos con y', () => {
    const audience: Audience = {
      household: false, roles: [], accounts: ['e3', 'e4'], excluded: [], onlyMe: false,
    };
    expect(describeAudience(audience, 'a1', members, 'a1')).toBe('Ana, Leo y Nora');
  });

  it('accounts con id desconocido → Otra persona', () => {
    const audience: Audience = {
      household: false, roles: [], accounts: ['e3', 'zzz'], excluded: [], onlyMe: false,
    };
    expect(describeAudience(audience, 'a1', members, 'a1')).toBe('Ana, Leo y Otra persona');
  });

  it('roles y accounts juntos → unidos con , ', () => {
    const audience: Audience = {
      household: false, roles: ['adult'], accounts: ['e4'], excluded: [], onlyMe: false,
    };
    expect(describeAudience(audience, 'a1', members, 'a1')).toBe('Adultos, Nora');
  });
});

// ── describeAudience: sin contradicciones ──────────────────────────────────────

describe('describeAudience: sin contradicciones', () => {
  it('solo cuentas [A, B], excluidos [B], propietario A → A una vez, sin " menos "', () => {
    const audience: Audience = {
      household: false, roles: [], accounts: ['a1', 'b1'], excluded: ['b1'], onlyMe: false,
    };
    const desc = describeAudience(audience, 'a1', members, 'a1');
    expect(desc).not.toContain(' menos ');
    expect(desc).toContain('Ana');
    expect(desc.split('Ana').length - 1).toBe(1);
  });

  it('roles adultos + cuentas [propietario, C] → propietario una sola vez', () => {
    const audience: Audience = {
      household: false, roles: ['adult', 'admin'], accounts: ['a1', 'c1'], excluded: [], onlyMe: false,
    };
    const desc = describeAudience(audience, 'a1', members, 'a1');
    expect(desc.split('Ana').length - 1).toBe(1);
    expect(desc).toContain('Carmen');
  });

  it('roles adultos + cuentas [C] + excluidos [D] (D no en cuentas) → contiene " menos D"', () => {
    const audience: Audience = {
      household: false, roles: ['adult', 'admin'], accounts: ['c1'], excluded: ['d1'], onlyMe: false,
    };
    const desc = describeAudience(audience, 'a1', members, 'a1');
    expect(desc).toContain(' menos ');
    expect(desc).toContain('Diego');
  });

  it('roles adultos + cuentas [C] + excluidos [C] → «Adultos menos Carmen», sin coma colgando', () => {
    const audience: Audience = {
      household: false, roles: ['adult', 'admin'], accounts: ['c1'], excluded: ['c1'], onlyMe: false,
    };
    const desc = describeAudience(audience, 'a1', members, 'a1');
    expect(desc).toBe('Adultos menos Carmen');
  });
});
