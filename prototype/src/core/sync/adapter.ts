import type { Operation, OpResult } from '../model';

/** Adaptador que envía operaciones al servidor y recibe resultados. */
export interface SyncAdapter {
  push(deviceId: string, ops: Operation[]): Promise<Record<string, OpResult>>;
}
