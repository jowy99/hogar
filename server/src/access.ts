export type Role = 'admin' | 'adult' | 'minor';

export interface Viewer {
  accountId: string;
  role: Role;
}

export interface Audience {
  household: boolean;
  onlyMe: boolean;
  roles: ('admin' | 'adult' | 'minor')[];
  accounts: string[];
  excluded: string[];
}

export interface Entity {
  type: string;
  data: {
    audience?: Audience;
    ownerId?: string;
    assigneeId?: string;
    purchased?: boolean;
    [key: string]: unknown;
  };
}

export function isValidAudience(a: unknown): a is Audience {
  if (a == null || typeof a !== 'object') return false;
  const obj = a as Record<string, unknown>;
  const keys = Object.keys(obj);
  if (keys.length !== 5) return false;
  if (typeof obj.household !== 'boolean') return false;
  if (typeof obj.onlyMe !== 'boolean') return false;
  if (!Array.isArray(obj.roles)) return false;
  if (!obj.roles.every((r: unknown) => r === 'admin' || r === 'adult' || r === 'minor')) return false;
  if (!Array.isArray(obj.accounts)) return false;
  if (!obj.accounts.every((c: unknown) => typeof c === 'string')) return false;
  if (!Array.isArray(obj.excluded)) return false;
  if (!obj.excluded.every((e: unknown) => typeof e === 'string')) return false;
  return true;
}

export function canSee(viewer: Viewer, entity: Entity): boolean {
  // Owner always sees
  if (entity.data.ownerId === viewer.accountId) return true;

  // No audience data → visible to any member
  if (!entity.data.audience) return true;

  if (!isValidAudience(entity.data.audience)) return false;

  const audience = entity.data.audience;

  // Exclusion takes priority
  if (audience.excluded.includes(viewer.accountId)) return false;

  // onlyMe → only owner (already handled above)
  if (audience.onlyMe) return false;

  // Household scope → yes
  if (audience.household) return true;

  // Account whitelist
  if (audience.accounts.includes(viewer.accountId)) return true;

  // Role whitelist
  if (audience.roles.includes(viewer.role)) return true;

  return false;
}

export function canWrite(viewer: Viewer, entity: Entity, action: string): boolean {
  // memberProfile: admin or self-accountId for create/update; admin only for delete
  if (entity.type === 'memberProfile') {
    if (action === 'delete') return viewer.role === 'admin';
    if (action === 'create' || action === 'update') {
      return viewer.role === 'admin' || entity.data.accountId === viewer.accountId;
    }
    return false;
  }

  // mealSuggestion: proposer can create while pending; admin/adult update; admin/adult/proposer(pending) delete
  if (entity.type === 'mealSuggestion') {
    if (action === 'create') {
      // Se crea siempre pendiente: aceptar o descartar es moderación, no parte de sugerir.
      return entity.data.proposedBy === viewer.accountId && entity.data.status === 'pending' && entity.data.reply == null;
    }
    if (action === 'update') {
      return viewer.role === 'admin' || viewer.role === 'adult';
    }
    if (action === 'delete') {
      if (viewer.role === 'admin' || viewer.role === 'adult') return true;
      return entity.data.proposedBy === viewer.accountId && entity.data.status === 'pending';
    }
    return false;
  }

  // routine: solo admin y adult pueden crear, actualizar o borrar; un menor, nunca.
  if (entity.type === 'routine') {
    if (action === 'create' || action === 'update' || action === 'delete') {
      return viewer.role === 'admin' || viewer.role === 'adult';
    }
    return false;
  }

  // swap: create solo si el viewer es `from`; update si es `from` o `to`; delete nunca.
  if (entity.type === 'swap') {
    if (action === 'create') {
      return entity.data.from === viewer.accountId;
    }
    if (action === 'update') {
      return entity.data.from === viewer.accountId || entity.data.to === viewer.accountId;
    }
    // delete: nunca (se cancela con status: 'cancelled')
    if (action === 'delete') {
      return false;
    }
    return false;
  }

  // Admin and adult always yes
  if (viewer.role === 'admin' || viewer.role === 'adult') return true;

  // Minor restrictions
  if (viewer.role === 'minor') {
    switch (action) {
      case 'update':
        return entity.type === 'task' && entity.data.assigneeId === viewer.accountId;
      case 'markPurchased':
        return entity.type === 'shoppingItem';
      case 'delete':
        return false;
      case 'create':
        // Marcar hecho un turno propio de una rutina crea su tarea ya terminada.
        if (entity.type === 'task') return entity.data.assigneeId === viewer.accountId && entity.data.done === true && !!entity.data.routineRef;
        return entity.type === 'shoppingItem';
      default:
        return false;
    }
  }

  return false;
}
