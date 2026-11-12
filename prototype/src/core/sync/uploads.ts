import type { Attachment } from '../model';
import { SyncHttpError } from './httpAdapter';

export interface PhotoStore {
  listPending(): Promise<Attachment[]>;
  getBlob(id: string): Promise<Blob | undefined>;
  setStatus(id: string, status: Attachment['status']): Promise<void>;
}

export interface Uploader {
  reserveAttachment(input: {
    attachmentId: string;
    householdId: string;
    recipeId: string;
    mime: string;
    size: number;
  }): Promise<'uploading' | 'available'>;
  uploadAttachment(id: string, blob: Blob, mime: string): Promise<void>;
}

export async function uploadPendingPhotos(
  uploader: Uploader,
  store: PhotoStore,
  householdId: string,
): Promise<{ uploaded: string[]; waiting: string[]; failed: string[] }> {
  const pending = await store.listPending();
  const uploaded: string[] = [];
  const waiting: string[] = [];
  const failed: string[] = [];

  for (const attachment of pending) {
    const blob = await store.getBlob(attachment.id);

    if (!blob) {
      failed.push(attachment.id);
      continue;
    }

    await store.setStatus(attachment.id, 'subiendo');

    try {
      const status = await uploader.reserveAttachment({
        attachmentId: attachment.id,
        householdId,
        recipeId: attachment.recipeId,
        mime: attachment.mime,
        size: attachment.size,
      });

      if (status === 'available') {
        await store.setStatus(attachment.id, 'disponible');
        uploaded.push(attachment.id);
      } else {
        await uploader.uploadAttachment(attachment.id, blob, attachment.mime);
        await store.setStatus(attachment.id, 'disponible');
        uploaded.push(attachment.id);
      }
    } catch (err) {
      if (err instanceof SyncHttpError && err.status === 404) {
        await store.setStatus(attachment.id, 'local');
        waiting.push(attachment.id);
      } else if (err instanceof SyncHttpError) {
        await store.setStatus(attachment.id, 'local');
        failed.push(attachment.id);
      } else {
        await store.setStatus(attachment.id, 'local');
        for (const remaining of pending.slice(pending.indexOf(attachment) + 1)) {
          waiting.push(remaining.id);
        }
        return { uploaded, waiting, failed };
      }
    }
  }

  return { uploaded, waiting, failed };
}
