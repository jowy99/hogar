import type { Operation } from '../model';

/** Estado de sincronización. */
export interface SyncStatus {
  online: boolean;
  pending: number;
  conflicts: { operation: Operation; current: unknown }[];
  lastSyncAt: string | null;
}
