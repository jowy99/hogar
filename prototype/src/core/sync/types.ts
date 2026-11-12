import type { ConflictCurrent, Operation } from '../model';

/** Estado de sincronización. */
export interface SyncStatus {
  online: boolean;
  pending: number;
  conflicts: { operation: Operation; current: ConflictCurrent }[];
  lastSyncAt: string | null;
}
