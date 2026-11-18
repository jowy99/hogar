import { describe, it, expect, vi } from 'vitest';
import type { Operation, OpResult } from '../model';
import { toWireOperation, SyncHttpError, createHttpAdapter } from './httpAdapter';

const baseOp: Operation = {
  operationId: 'op-1',
  scopeId: 'scope-1',
  entityId: 'entity-1',
  entityType: 'task',
  action: 'create',
  baseVersion: null,
  dependsOn: [],
  payload: { id: 'local-1', version: 0, title: 'Tarea' },
  createdAt: '2026-11-11T12:00:00.000Z',
};

function mockResponse(body: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(body), init);
}

function mockError(status: number, body?: unknown): Response {
  return new Response(body != null ? JSON.stringify(body) : null, {
    status,
    statusText: body != null ? undefined : 'Internal Server Error',
  });
}

describe('toWireOperation', () => {
  it('quita id y version del payload plano', () => {
    const result = toWireOperation(baseOp);
    expect(result.payload).toEqual({ title: 'Tarea' });
    expect((baseOp.payload as Record<string, unknown>).id).toBe('local-1');
    expect((baseOp.payload as Record<string, unknown>).version).toBe(0);
  });

  it('no modifica la operacion original', () => {
    toWireOperation(baseOp);
    expect((baseOp.payload as Record<string, unknown>).id).toBe('local-1');
  });

  it('no toca payloads que no son objetos', () => {
    const op = { ...baseOp, payload: null };
    expect(toWireOperation(op).payload).toBeNull();
  });
});

describe('SyncHttpError', () => {
  it('almacena status y code', () => {
    const err = new SyncHttpError(400, 'VALIDATION_FAILED');
    expect(err.status).toBe(400);
    expect(err.code).toBe('VALIDATION_FAILED');
    expect(err.name).toBe('SyncHttpError');
  });
});

describe('createHttpAdapter', () => {
  function makeAdapter(fetchMock: typeof fetch) {
    return createHttpAdapter({
      baseUrl: 'http://localhost:3000',
      testAccount: 'acc-uuid-1',
      fetchFn: fetchMock,
    });
  }

  it('envia URL, metodo, cabeceras y cuerpo correctos', async () => {
    const mock = vi.fn<typeof fetch>();
    mock.mockImplementation(async () =>
      mockResponse({ results: { 'op-1': { status: 'applied', version: 1 } } })
    );
    const adapter = makeAdapter(mock);
    await adapter.push('dev-1', [baseOp]);

    const [url, init] = mock.mock.calls[0];
    expect(url).toBe('http://localhost:3000/sync/push');
    expect(init).toMatchObject({ method: 'POST' });
    expect((init!.headers as Record<string, string>)['content-type']).toBe('application/json');
    expect((init!.headers as Record<string, string>)['x-test-account']).toBe('acc-uuid-1');

    const body = JSON.parse((init!.body as string));
    expect(body.deviceId).toBe('dev-1');
    expect(body.operations[0].operationId).toBe('op-1');
    expect((body.operations[0].payload as Record<string, unknown>).id).toBeUndefined();
    expect((body.operations[0].payload as Record<string, unknown>).version).toBeUndefined();
    expect((body.operations[0].payload as Record<string, unknown>).title).toBe('Tarea');
  });

  it('quita la barra final de baseUrl', async () => {
    const mock = vi.fn<typeof fetch>();
    mock.mockImplementation(async () => mockResponse({ results: {} }));
    const adapter = createHttpAdapter({
      baseUrl: 'http://localhost:3000/',
      testAccount: 'acc-uuid-1',
      fetchFn: mock,
    });
    await adapter.push('dev-1', []);
    expect(mock.mock.calls[0][0]).toBe('http://localhost:3000/sync/push');
  });

  it('devuelve los resultados cuando 200', async () => {
    const expected: Record<string, OpResult> = {
      'op-1': { status: 'applied', version: 2 },
    };
    const mock = vi.fn<typeof fetch>();
    mock.mockImplementation(async () => mockResponse({ results: expected }));
    const adapter = makeAdapter(mock);
    const res = await adapter.push('dev-1', [baseOp]);
    expect(res).toStrictEqual(expected);
  });

  it('lanza SyncHttpError con 400 y code', async () => {
    const mock = vi.fn<typeof fetch>();
    mock.mockImplementation(async () => mockError(400, { code: 'VALIDATION_FAILED' }));
    const adapter = makeAdapter(mock);
    await expect(adapter.push('dev-1', [baseOp])).rejects.toBeInstanceOf(SyncHttpError);
    try {
      await adapter.push('dev-1', [baseOp]);
    } catch (e) {
      expect(e).toBeInstanceOf(SyncHttpError);
      expect((e as SyncHttpError).status).toBe(400);
      expect((e as SyncHttpError).code).toBe('VALIDATION_FAILED');
    }
  });

  it('lanza SyncHttpError con code null cuando 500 y cuerpo no JSON', async () => {
    const mock = vi.fn<typeof fetch>();
    mock.mockImplementation(async () => {
      const res = mockError(500, 'Internal Server Error');
      Object.defineProperty(res, 'json', { value: () => { throw new Error('not json'); } });
      return res;
    });
    const adapter = makeAdapter(mock);
    try {
      await adapter.push('dev-1', [baseOp]);
    } catch (e) {
      expect(e).toBeInstanceOf(SyncHttpError);
      expect((e as SyncHttpError).status).toBe(500);
      expect((e as SyncHttpError).code).toBeNull();
    }
  });

  it('propaga error de red', async () => {
    const mock = vi.fn<typeof fetch>();
    mock.mockRejectedValue(new Error('Network failure'));
    const adapter = makeAdapter(mock);
    await expect(adapter.push('dev-1', [baseOp])).rejects.toThrow('Network failure');
  });
});

describe('createHttpAdapter.reserveAttachment', () => {
  it('envía URL, metodo, cabeceras y cuerpo correctos', async () => {
    const mock = vi.fn<typeof fetch>();
    mock.mockImplementation(
      async () =>
        mockResponse({ attachmentId: 'att-1', status: 'uploading' })
    );
    const adapter = createHttpAdapter({
      baseUrl: 'http://localhost:3000',
      testAccount: 'acc-uuid-1',
      fetchFn: mock,
    });

    const input = {
      attachmentId: 'att-1',
      householdId: 'hog-1',
      recipeId: 'rec-1',
      mime: 'image/jpeg',
      size: 12345,
    };
    const status = await adapter.reserveAttachment(input);

    expect(status).toBe('uploading');
    const [url, init] = mock.mock.calls[0];
    expect(url).toBe('http://localhost:3000/attachments');
    expect(init).toMatchObject({ method: 'POST' });
    expect((init!.headers as Record<string, string>)['content-type']).toBe('application/json');
    expect((init!.headers as Record<string, string>)['x-test-account']).toBe('acc-uuid-1');
    const body = JSON.parse((init!.body as string));
    expect(body).toStrictEqual(input);
  });

  it('devuelve "available" cuando el servidor lo responde', async () => {
    const mock = vi.fn<typeof fetch>();
    mock.mockImplementation(async () =>
      mockResponse({ attachmentId: 'att-1', status: 'available' })
    );
    const adapter = createHttpAdapter({
      baseUrl: 'http://localhost:3000',
      testAccount: 'acc-1',
      fetchFn: mock,
    });
    const status = await adapter.reserveAttachment({
      attachmentId: 'att-1',
      householdId: 'hog-1',
      recipeId: 'rec-1',
      mime: 'image/png',
      size: 100,
    });
    expect(status).toBe('available');
  });

  it('lanza SyncHttpError con 404', async () => {
    const mock = vi.fn<typeof fetch>();
    mock.mockImplementation(async () => mockError(404, { code: 'NOT_FOUND' }));
    const adapter = createHttpAdapter({
      baseUrl: 'http://localhost:3000',
      testAccount: 'acc-1',
      fetchFn: mock,
    });
    await expect(
      adapter.reserveAttachment({
        attachmentId: 'att-1',
        householdId: 'hog-1',
        recipeId: 'rec-1',
        mime: 'image/jpeg',
        size: 100,
      })
    ).rejects.toBeInstanceOf(SyncHttpError);
  });
});

describe('createHttpAdapter.uploadAttachment', () => {
  it('envía binario con content-type correcto', async () => {
    const mock = vi.fn<typeof fetch>();
    mock.mockImplementation(async () =>
      mockResponse({ attachmentId: 'att-1', status: 'available' })
    );
    const adapter = createHttpAdapter({
      baseUrl: 'http://localhost:3000',
      testAccount: 'acc-uuid-1',
      fetchFn: mock,
    });

    const blob = new Blob(['data'], { type: 'image/jpeg' });
    await adapter.uploadAttachment('att-1', blob, 'image/jpeg');

    const [url, init] = mock.mock.calls[0];
    expect(url).toBe('http://localhost:3000/attachments/att-1/content');
    expect(init).toMatchObject({ method: 'PUT' });
    expect((init!.headers as Record<string, string>)['content-type']).toBe('image/jpeg');
    expect((init!.headers as Record<string, string>)['x-test-account']).toBe('acc-uuid-1');
    expect(init!.body).toBe(blob);
  });

  it('lanza SyncHttpError con 403', async () => {
    const mock = vi.fn<typeof fetch>();
    mock.mockImplementation(async () => mockError(403, { code: 'FORBIDDEN' }));
    const adapter = createHttpAdapter({
      baseUrl: 'http://localhost:3000',
      testAccount: 'acc-1',
      fetchFn: mock,
    });
    const blob = new Blob(['data'], { type: 'image/png' });
    await expect(adapter.uploadAttachment('att-1', blob, 'image/png')).rejects.toBeInstanceOf(SyncHttpError);
  });
});

describe('createHttpAdapter.pull', () => {
  const pullBody = { changes: [], removed: [], cursor: 'c-1', cursorExpired: false };

  it('pide la copia inicial sin cursor y luego con cursor', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(mockResponse(pullBody));
    const adapter = createHttpAdapter({ baseUrl: 'http://api.test/', testAccount: 'acc-1', fetchFn });

    expect(await adapter.pull!('hogar-1', 'dev-1', null)).toEqual(pullBody);
    expect(fetchFn.mock.calls[0][0]).toBe('http://api.test/sync/pull?householdId=hogar-1&deviceId=dev-1');
    expect(fetchFn.mock.calls[0][1]).toEqual({ headers: { 'x-test-account': 'acc-1' }, credentials: 'include' });

    fetchFn.mockResolvedValue(mockResponse(pullBody));
    await adapter.pull!('hogar-1', 'dev-1', 'abc');
    expect(fetchFn.mock.calls[1][0]).toBe('http://api.test/sync/pull?householdId=hogar-1&deviceId=dev-1&cursor=abc');
  });

  it('404 (acceso retirado) lanza SyncHttpError con NOT_FOUND', async () => {
    const fetchFn = vi.fn<typeof fetch>().mockResolvedValue(mockError(404, { code: 'NOT_FOUND' }));
    const adapter = createHttpAdapter({ baseUrl: 'http://api.test', testAccount: 'acc-1', fetchFn });
    await expect(adapter.pull!('hogar-1', 'dev-1', null)).rejects.toMatchObject({ status: 404, code: 'NOT_FOUND' });
  });
});

describe('createHttpAdapter sin testAccount', () => {
  it('push no envía x-test-account pero sí credentials: include', async () => {
    const mock = vi.fn<typeof fetch>();
    mock.mockImplementation(async () =>
      mockResponse({ results: { 'op-1': { status: 'applied', version: 1 } } })
    );
    const adapter = createHttpAdapter({
      baseUrl: 'http://localhost:3000',
      fetchFn: mock,
    });
    await adapter.push('dev-1', [baseOp]);

    const [_url, init] = mock.mock.calls[0];
    expect((init!.headers as Record<string, string>)['x-test-account']).toBeUndefined();
    expect(init!.credentials).toBe('include');
  });
});

describe('createHttpAdapter sesion-caducada', () => {
  it('con 401 emite sesion-caducada y rechaza la promesa', async () => {
    const mock = vi.fn<typeof fetch>();
    mock.mockImplementation(async () => mockError(401, { code: 'UNAUTHORIZED' }));
    const adapter = createHttpAdapter({
      baseUrl: 'http://localhost:3000',
      testAccount: 'acc-1',
      fetchFn: mock,
    });

    const target = new EventTarget();
    const listener = vi.fn();
    target.addEventListener('sesion-caducada', listener);
    const orig = globalThis.dispatchEvent;
    (globalThis as Record<string, unknown>).dispatchEvent = target.dispatchEvent.bind(target);
    await expect(adapter.push('dev-1', [baseOp])).rejects.toBeInstanceOf(SyncHttpError);
    expect(listener).toHaveBeenCalledTimes(1);
    (globalThis as Record<string, unknown>).dispatchEvent = orig;
  });
});
