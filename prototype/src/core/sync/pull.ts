import type { SyncAdapter } from './adapter';
import { SyncHttpError } from './httpAdapter';
import { applyPull, getCursor, purgeHousehold } from '../storage/pullStore';

/**
 * Ejecuta un pull completo.
 * Devuelve el resultado de la operación.
 */
export async function pullNow(
  adapter: SyncAdapter,
  deviceId: string,
  householdId: string,
  now = new Date().toISOString(),
): Promise<'ok' | 'revoked' | 'unsupported' | 'offline'> {
  if (!adapter.pull) return 'unsupported';

  const cursor = await getCursor(householdId);

  try {
    const res = await adapter.pull(householdId, deviceId, cursor);
    await applyPull(householdId, res, cursor === null || res.cursorExpired, now);
    return 'ok';
  } catch (err) {
    if (err instanceof SyncHttpError && err.status === 404) {
      await purgeHousehold();
      return 'revoked';
    }
    return 'offline';
  }
}

/**
 * Devuelve true si la copia local tiene más de `days` días
 * desde la última verificación. Sin fecha → false (nunca sincronizado).
 */
export function isCopyExpired(lastVerifiedAt: string | null, now: Date, days = 30): boolean {
  if (!lastVerifiedAt) return false;
  const verified = new Date(lastVerifiedAt).getTime();
  const diff = now.getTime() - verified;
  return diff > days * 24 * 60 * 60 * 1000;
}
