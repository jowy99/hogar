import type { Operation, OpResult } from '../model';
import type { PullResponse } from './types';

/** Adaptador que envía operaciones al servidor y recibe resultados. */
export interface SyncAdapter {
  push(deviceId: string, ops: Operation[]): Promise<Record<string, OpResult>>;
  /** Cambios desde `cursor` (sin cursor: copia inicial). Opcional: el adaptador simulado no lo implementa. */
  pull?(householdId: string, deviceId: string, cursor: string | null): Promise<PullResponse>;
}
