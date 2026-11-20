/** Audiencia de eventos: control de acceso y descripciones. */

// ── Tipos ─────────────────────────────────────────────────────────────────────

/** Rol dentro del hogar. */
export type HouseholdRole = 'admin' | 'adult' | 'minor';

/** Audiencia de un evento. */
export interface Audience {
  household: boolean;
  roles: HouseholdRole[];
  accounts: string[];
  excluded: string[];
  onlyMe: boolean;
}

/** Identidad del usuario que consulta. */
export interface Viewer {
  accountId: string;
  role: HouseholdRole;
}

/** Miembro del hogar para descripciones. */
export interface AudienceMember {
  id: string;
  name: string;
  role: HouseholdRole;
}

// ── Funciones ─────────────────────────────────────────────────────────────────

/**
 * Decide si `viewer` puede ver el evento creado por `ownerId`.
 *
 * Mismo orden que aplica el servidor:
 * 1. El propietario siempre ve su evento.
 * 2. Si está en `excluded` → no lo ve.
 * 3. Si `onlyMe` → solo el propietario (ya filtrado arriba).
 * 4. Si `household` → todo el hogar.
 * 5. Si está en `accounts`.
 * 6. Si su `role` está en `roles`.
 * 7. En caso contrario → no lo ve.
 */
export function canSeeEvent(
  viewer: Viewer,
  ownerId: string,
  audience: Audience,
): boolean {
  if (ownerId === viewer.accountId) return true;
  if (audience.excluded.includes(viewer.accountId)) return false;
  if (audience.onlyMe) return false;
  if (audience.household) return true;
  if (audience.accounts.includes(viewer.accountId)) return true;
  if (audience.roles.includes(viewer.role)) return true;
  return false;
}

/**
 * Convierte un array legacy de ids (todos venían el evento) a la estructura
 * moderna de `Audience`.
 *
 * - Lista vacía → `ownerFallback`.
 * - Un solo id → `onlyMe: true`.
 * - Varios ids → `accounts` con todos menos el propietario.
 */
export function fromLegacyAudience(
  ids: string[],
  ownerFallback: string,
): { ownerId: string; audience: Audience } {
  const ownerId = ids.length > 0 ? ids[0] : ownerFallback;

  if (ids.length === 1) {
    return {
      ownerId,
      audience: { household: false, roles: [], accounts: [], excluded: [], onlyMe: true },
    };
  }

  const accounts = ids.slice(1);
  return {
    ownerId,
    audience: { household: false, roles: [], accounts, excluded: [], onlyMe: false },
  };
}

/** Nombres legibles en español por rol. */
const ROLE_LABELS: Record<HouseholdRole, string> = {
  admin: 'Administración',
  adult: 'Adultos',
  minor: 'Menores',
};

/**
 * Descripción en español de la audiencia para la interfaz.
 */
export function describeAudience(
  audience: Audience,
  ownerId: string,
  members: AudienceMember[],
  viewerId: string,
): string {
  const fmt = new Intl.ListFormat('es', { style: 'long', type: 'conjunction' });

  // Helper: buscar nombre de miembro por id
  const findName = (id: string): string => {
    const member = members.find((m) => m.id === id);
    return member ? member.name : 'Otra persona';
  };

  // ── onlyMe ──
  if (audience.onlyMe) {
    return ownerId === viewerId ? 'Solo yo' : 'Solo ' + findName(ownerId);
  }

  // ── household ──
  if (audience.household) {
    if (audience.excluded.length === 0) return 'Todo el hogar';
    const names = audience.excluded.map(findName);
    return 'Todo el hogar menos ' + fmt.format(names);
  }

  // Cuentas incluidas (sin excluidos)
  const included = audience.accounts.filter((id) => !audience.excluded.includes(id));

  // ── roles ──
  if (audience.roles.length > 0) {
    const roles = [...audience.roles].sort();
    let label: string;

    if (roles.length === 2 && roles[0] === 'admin' && roles[1] === 'adult') {
      label = 'Adultos';
    } else if (roles.length === 1 && roles[0] === 'minor') {
      label = 'Menores';
    } else {
      label = roles.map((r) => ROLE_LABELS[r]).join(' y ');
    }

    // ── accounts también presentes ──
    if (included.length > 0) {
      let accPart = fmt.format(included.map(findName));
      const exclSolo = audience.excluded.filter((id) => !audience.accounts.includes(id));
      if (exclSolo.length > 0) {
        accPart += ' menos ' + fmt.format(exclSolo.map(findName));
      }
      return label + ', ' + accPart;
    }

    if (audience.excluded.length > 0) {
      const names = audience.excluded.map(findName);
      return label + ' menos ' + fmt.format(names);
    }
    return label;
  }

  // ── accounts ── (la persona propietaria siempre lo ve: se nombra la primera)
  if (audience.accounts.length > 0) {
    const names = [ownerId, ...included.filter((id) => id !== ownerId)].map(findName);
    let base = fmt.format(names);
    const exclSolo = audience.excluded.filter((id) => !audience.accounts.includes(id));
    if (exclSolo.length > 0) {
      base += ' menos ' + fmt.format(exclSolo.map(findName));
    }
    return base;
  }

  // Sin audiencia definida
  return '';
}
