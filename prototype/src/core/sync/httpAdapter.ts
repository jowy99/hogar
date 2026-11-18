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
  testAccount?: string;
  fetchFn?: typeof fetch;
}): SyncAdapter & {
  reserveAttachment(input: {
    attachmentId: string;
    householdId: string;
    recipeId: string;
    mime: string;
    size: number;
  }): Promise<'uploading' | 'available'>;
  uploadAttachment(id: string, blob: Blob, mime: string): Promise<void>;
} {
  const baseUrl = opts.baseUrl.replace(/\/$/, '');
  const fetchFn: typeof fetch = opts.fetchFn ?? fetch;

  function headers(extra: Record<string, string> = {}): Record<string, string> {
    const base = { ...extra };
    if (opts.testAccount) base['x-test-account'] = opts.testAccount;
    return base;
  }

  async function checkResponse(res: Response): Promise<void> {
    if (res.ok) return;
    if (res.status === 401) {
      globalThis.dispatchEvent?.(new Event('sesion-caducada'));
    }
    throw await httpError(res);
  }

  return {
    async push(deviceId, ops) {
      const body = {
        deviceId,
        operations: ops.map(toWireOperation),
      };

      const res = await fetchFn(`${baseUrl}/sync/push`, {
        method: 'POST',
        headers: headers({ 'content-type': 'application/json' }),
        credentials: 'include',
        body: JSON.stringify(body),
      });

      await checkResponse(res);
      const json = (await res.json()) as { results: Record<string, OpResult> };
      return json.results;
    },

    async pull(householdId, deviceId, cursor) {
      const q = new URLSearchParams({ householdId, deviceId });
      if (cursor) q.set('cursor', cursor);
      const res = await fetchFn(`${baseUrl}/sync/pull?${q}`, {
        headers: headers(),
        credentials: 'include',
      });
      await checkResponse(res);
      return (await res.json()) as PullResponse;
    },

    async reserveAttachment(input) {
      const res = await fetchFn(`${baseUrl}/attachments`, {
        method: 'POST',
        headers: headers({ 'content-type': 'application/json' }),
        credentials: 'include',
        body: JSON.stringify(input),
      });
      await checkResponse(res);
      const json = (await res.json()) as { attachmentId: string; status: 'uploading' | 'available' };
      return json.status;
    },

    async uploadAttachment(id, blob, mime) {
      const res = await fetchFn(`${baseUrl}/attachments/${id}/content`, {
        method: 'PUT',
        headers: headers({ 'content-type': mime }),
        credentials: 'include',
        body: blob,
      });
      await checkResponse(res);
    },
  };
}

/** Tipo del adaptador HTTP completo. */
export type HttpAdapter = ReturnType<typeof createHttpAdapter>;

async function httpError(res: Response): Promise<SyncHttpError> {
  try {
    const json = (await res.json()) as { code?: string };
    return new SyncHttpError(res.status, json.code ?? null);
  } catch {
    return new SyncHttpError(res.status, null);
  }
}
