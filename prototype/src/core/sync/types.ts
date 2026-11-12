import type { ConflictCurrent, Operation } from '../model';

/** Estado de sincronización. */
export interface SyncStatus {
  online: boolean;
  pending: number;
  conflicts: { operation: Operation; current: ConflictCurrent }[];
  lastSyncAt: string | null;
}

/** Tipo de entidad que puede llegar del servidor (pull-response.json). */
export type ServerEntityType = 'task' | 'calendarEvent' | 'recipe' | 'meal' | 'shoppingItem' | 'attachment' | 'memberProfile' | 'mealSuggestion' | 'routine' | 'swap';

/** Respuesta de GET /sync/pull (CON-02, contracts/schemas/pull-response.json). */
export interface PullResponse {
  changes: { entityType: ServerEntityType; entityId: string; version: number; data: object }[];
  removed: { entityType: ServerEntityType; entityId: string; reason: 'revoked' | 'deleted' }[];
  cursor: string;
  cursorExpired: boolean;
}
