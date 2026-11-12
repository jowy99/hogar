import { describe, it, expect } from 'vitest';
import type { Attachment } from '../model';
import { SyncHttpError } from './httpAdapter';
import { uploadPendingPhotos } from './uploads';

function mockAttachment(overrides: Partial<Attachment> = {}): Attachment {
  return {
    id: 'att-1',
    recipeId: 'rec-1',
    mime: 'image/jpeg',
    size: 1000,
    status: 'local',
    ...overrides,
  };
}

function makeStore(
  pending: Attachment[],
  blobs: Map<string, Blob>,
  statusCalls: string[] = [],
): import('./uploads').PhotoStore {
  return {
    listPending: async () => pending,
    getBlob: async (id: string) => blobs.get(id),
    setStatus: async (id: string, status: Attachment['status']) => {
      statusCalls.push(`${id} → ${status}`);
      const att = pending.find((a) => a.id === id);
      if (att) att.status = status;
    },
  };
}

function makeUploader(
  reserveResult: 'uploading' | 'available',
  uploadCalledWith: string[] = [],
): import('./uploads').Uploader {
  return {
    reserveAttachment: async () => reserveResult,
    uploadAttachment: async (id: string, _blob: Blob, mime: string) => {
      uploadCalledWith.push(`${id} (${mime})`);
    },
  };
}

describe('uploadPendingPhotos', () => {
  it('sube dos fotos', async () => {
    const statusCalls: string[] = [];
    const uploadCalled: string[] = [];
    const pending = [mockAttachment({ id: 'att-1' }), mockAttachment({ id: 'att-2' })];
    const blobs = new Map<string, Blob>([
      ['att-1', new Blob(['data1'])],
      ['att-2', new Blob(['data2'])],
    ]);

    const result = await uploadPendingPhotos(
      makeUploader('uploading', uploadCalled),
      makeStore(pending, blobs, statusCalls),
      'hog-1',
    );

    expect(result.uploaded).toEqual(['att-1', 'att-2']);
    expect(result.waiting).toEqual([]);
    expect(result.failed).toEqual([]);
    expect(uploadCalled).toEqual(['att-1 (image/jpeg)', 'att-2 (image/jpeg)']);
  });

  it('reserva "available" no vuelve a subir', async () => {
    const uploadCalled: string[] = [];
    const pending = [mockAttachment({ id: 'att-1' })];
    const blobs = new Map<string, Blob>([['att-1', new Blob(['data'])]]);

    const result = await uploadPendingPhotos(
      makeUploader('available', uploadCalled),
      makeStore(pending, blobs),
      'hog-1',
    );

    expect(result.uploaded).toEqual(['att-1']);
    expect(uploadCalled).toEqual([]);
  });

  it('404 queda en waiting con estado "local"', async () => {
    const statusCalls: string[] = [];
    const pending = [mockAttachment({ id: 'att-1' })];
    const blobs = new Map<string, Blob>([['att-1', new Blob(['data'])]]);

    const uploader = {
      reserveAttachment: async () => {
        throw new SyncHttpError(404, 'NOT_FOUND');
      },
      uploadAttachment: async () => {},
    };

    const result = await uploadPendingPhotos(uploader, makeStore(pending, blobs, statusCalls), 'hog-1');

    expect(result.waiting).toEqual(['att-1']);
    expect(result.uploaded).toEqual([]);
    expect(result.failed).toEqual([]);
    expect(statusCalls).toContain('att-1 → local');
    expect(pending[0].status).toBe('local');
  });

  it('403 queda en failed y sigue con la siguiente', async () => {
    const statusCalls: string[] = [];
    const pending = [
      mockAttachment({ id: 'att-1' }),
      mockAttachment({ id: 'att-2' }),
    ];
    const blobs = new Map<string, Blob>([
      ['att-1', new Blob(['data1'])],
      ['att-2', new Blob(['data2'])],
    ]);

    const uploader = {
      reserveAttachment: async () => {
        throw new SyncHttpError(403, 'FORBIDDEN');
      },
      uploadAttachment: async () => {},
    };

    const result = await uploadPendingPhotos(
      uploader,
      makeStore(pending, blobs, statusCalls),
      'hog-1',
    );

    expect(result.failed).toEqual(['att-1', 'att-2']);
    expect(result.uploaded).toEqual([]);
    expect(result.waiting).toEqual([]);
    expect(statusCalls).toContain('att-1 → local');
    expect(statusCalls).toContain('att-2 → local');
  });

  it('un error de red para y deja el resto en waiting', async () => {
    const statusCalls: string[] = [];
    const pending = [
      mockAttachment({ id: 'att-1' }),
      mockAttachment({ id: 'att-2' }),
      mockAttachment({ id: 'att-3' }),
    ];
    const blobs = new Map<string, Blob>([
      ['att-1', new Blob(['data1'])],
      ['att-2', new Blob(['data2'])],
      ['att-3', new Blob(['data3'])],
    ]);

    const uploader = {
      reserveAttachment: async () => {
        throw new Error('Network failure');
      },
      uploadAttachment: async () => {},
    };

    const result = await uploadPendingPhotos(
      uploader,
      makeStore(pending, blobs, statusCalls),
      'hog-1',
    );

    expect(result.uploaded).toEqual([]);
    expect(result.waiting).toEqual(['att-2', 'att-3']);
    expect(result.failed).toEqual([]);
    expect(statusCalls).toContain('att-1 → local');
  });

  it('sin blob → failed', async () => {
    const statusCalls: string[] = [];
    const pending = [mockAttachment({ id: 'att-1' })];
    const blobs = new Map<string, Blob>();

    const result = await uploadPendingPhotos(
      makeUploader('uploading'),
      makeStore(pending, blobs, statusCalls),
      'hog-1',
    );

    expect(result.failed).toEqual(['att-1']);
    expect(result.uploaded).toEqual([]);
    expect(result.waiting).toEqual([]);
  });

  it('comprueba el orden de las llamadas a setStatus', async () => {
    const statusCalls: string[] = [];
    const pending = [mockAttachment({ id: 'att-1' })];
    const blobs = new Map<string, Blob>([['att-1', new Blob(['data'])]]);

    await uploadPendingPhotos(
      makeUploader('uploading'),
      makeStore(pending, blobs, statusCalls),
      'hog-1',
    );

    expect(statusCalls).toEqual(['att-1 → subiendo', 'att-1 → disponible']);
  });
});
