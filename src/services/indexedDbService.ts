import type { OfflineQueueItem } from '../types/granum';

const DB_NAME = 'granum_offline_db';
const DB_VERSION = 1;
const STORE_MEDIA = 'media_files';
const STORE_QUEUE = 'offline_queue';

export interface StoredMediaRecord {
  id: string;
  file: File;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        db.createObjectStore(STORE_MEDIA, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_QUEUE)) {
        const queueStore = db.createObjectStore(STORE_QUEUE, { keyPath: 'queueId' });
        queueStore.createIndex('producerId', 'producerId', { unique: false });
        queueStore.createIndex('status', 'status', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function saveMediaFile(id: string, file: File): Promise<StoredMediaRecord> {
  const db = await openDatabase();
  const record: StoredMediaRecord = {
    id,
    file,
    fileName: file.name,
    mimeType: file.type || 'image/jpeg',
    sizeBytes: file.size,
    createdAt: new Date().toISOString(),
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readwrite');
    tx.objectStore(STORE_MEDIA).put(record);
    tx.oncomplete = () => resolve(record);
    tx.onerror = () => reject(tx.error ?? new Error('Failed to store media file'));
  });
}

export async function getMediaFile(id: string): Promise<StoredMediaRecord | null> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readonly');
    const req = tx.objectStore(STORE_MEDIA).get(id);
    req.onsuccess = () => resolve((req.result as StoredMediaRecord | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error('Failed to read media file'));
  });
}

export async function deleteMediaFile(id: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readwrite');
    tx.objectStore(STORE_MEDIA).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete media file'));
  });
}

export async function putQueueItem(item: OfflineQueueItem): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, 'readwrite');
    tx.objectStore(STORE_QUEUE).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save queue item'));
  });
}

export async function getQueueItems(producerId?: string): Promise<OfflineQueueItem[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, 'readonly');
    const store = tx.objectStore(STORE_QUEUE);
    const req = store.getAll();
    req.onsuccess = () => {
      const all = (req.result as OfflineQueueItem[]) ?? [];
      const filtered = producerId ? all.filter((item) => item.producerId === producerId) : all;
      filtered.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      resolve(filtered);
    };
    req.onerror = () => reject(req.error ?? new Error('Failed to list queue items'));
  });
}

export async function removeQueueItem(queueId: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, 'readwrite');
    tx.objectStore(STORE_QUEUE).delete(queueId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to remove queue item'));
  });
}
