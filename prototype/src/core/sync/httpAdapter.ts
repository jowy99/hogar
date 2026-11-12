import type { Operation, OpResult } from '../model';
import type { SyncAdapter } from './adapter';
import type { PullResponse } from './types';

/** Quita `id` y `version` del payload plano para enviarlo al servidor. */
export function toWireOperation(op: Operation): Operation {
  const { payload, ...rest } = op;
  if (payload != null && typeof payload === 'object' && !Array.isArray(payload)) {
    const { id: _id, version: _version, ...clean } = payload as Record<string, unknown>;
    return { ...rest, payload: clean };
  }
  return { ...op, payload };
}

/** Error lanzado por el adaptador HTTP cuando el servidor responde con fallo. */
export class SyncHttpError extends Error {
  status: number;
  code: string | null;

  constructor(status: number, code: string | null) {
    super(`SyncHttpError ${status}${code ? ` ${code}` : ''}`);
    this.name = 'SyncHttpError';
    this.status = status;
    this.code = code;
  }
}

/** Crea un `SyncAdapter` que envía operaciones por HTTP. */
export function createHttpAdapter(opts: {
  baseUrl: string;
  accountId: string;
  fetchFn?: typeof fetch;
}): SyncAdapter {
  const baseUrl = opts.baseUrl.replace(/\/$/, '');
  const fetchFn: typeof fetch = opts.fetchFn ?? fetch;

  return {
    async push(deviceId, ops) {
      const body = {
        deviceId,
        operations: ops.map(toWireOperation),
      };

      const res = await fetchFn(`${baseUrl}/sync/push`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-test-account': opts.accountId,
        },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        const json = (await res.json()) as { results: Record<string, OpResult> };
        return json.results;
      }

      throw await httpError(res);
    },

    async pull(householdId, deviceId, cursor) {
      const q = new URLSearchParams({ householdId, deviceId });
      if (cursor) q.set('cursor', cursor);
      const res = await fetchFn(`${baseUrl}/sync/pull?${q}`, { headers: { 'x-test-account': opts.accountId } });
      if (res.ok) return (await res.json()) as PullResponse;
      throw await httpError(res);
    },
  };
}

async function httpError(res: Response): Promise<SyncHttpError> {
  try {
    const json = (await res.json()) as { code?: string };
    return new SyncHttpError(res.status, json.code ?? null);
  } catch {
    return new SyncHttpError(res.status, null);
  }
}
