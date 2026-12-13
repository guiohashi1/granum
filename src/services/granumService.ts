import type {
  Finca,
  GranumUser,
  OfflineQueueItem,
  OriginLot,
  PhotoAttachment,
  PublicTraceabilityBundle,
  RoastLot,
  UserRole,
} from '../types/granum';
import {
  deleteMediaFile,
  getMediaFile,
  getQueueItems,
  putQueueItem,
  removeQueueItem,
  saveMediaFile,
} from './indexedDbService';
import { SEED_FINCAS, SEED_ORIGIN_LOTS, SEED_ROAST_LOTS, SEED_USERS } from './seedData';

const KEYS = {
  users: 'granum_users_v1',
  session: 'granum_session_v1',
  fincas: 'granum_fincas_v1',
  originLots: 'granum_origin_lots_v1',
  roastLots: 'granum_roast_lots_v1',
  translationCache: 'granum_translation_cache_v1',
  simOffline: 'granum_simulated_offline_v1',
};

type Listener = () => void;
const listeners = new Set<Listener>();

function emitChange() {
  listeners.forEach((fn) => fn());
}

export function subscribeStore(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export function ensureSeeded(): void {
  if (!localStorage.getItem(KEYS.users)) {
    writeJson(KEYS.users, SEED_USERS);
  }
  if (!localStorage.getItem(KEYS.fincas)) {
    writeJson(KEYS.fincas, SEED_FINCAS);
  }
  if (!localStorage.getItem(KEYS.originLots)) {
    writeJson(KEYS.originLots, SEED_ORIGIN_LOTS);
  }
  if (!localStorage.getItem(KEYS.roastLots)) {
    writeJson(KEYS.roastLots, SEED_ROAST_LOTS);
  }
}

// Simulated offline toggle for Productor field-testing (T01)
export function getSimulatedOffline(): boolean {
  return localStorage.getItem(KEYS.simOffline) === 'true';
}

export function setSimulatedOffline(offline: boolean): void {
  localStorage.setItem(KEYS.simOffline, offline ? 'true' : 'false');
  emitChange();
}

export function isEffectiveOnline(): boolean {
  const browserOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
  return browserOnline && !getSimulatedOffline();
}

// -----------------------------------------------------------------------------
// Auth Adapter (Cognito-shaped isolation; Admin is seeded-only)
// -----------------------------------------------------------------------------

export const authAdapter = {
  listUsers(): GranumUser[] {
    ensureSeeded();
    return readJson<GranumUser[]>(KEYS.users, SEED_USERS);
  },

  getCurrentUser(): GranumUser | null {
    ensureSeeded();
    const userId = localStorage.getItem(KEYS.session);
    if (!userId) return null;
    const users = this.listUsers();
    return users.find((u) => u.id === userId) ?? null;
  },

  loginDemo(userId: string): GranumUser {
    ensureSeeded();
    const users = this.listUsers();
    const found = users.find((u) => u.id === userId);
    if (!found) throw new Error('Usuario demo no encontrado.');
    localStorage.setItem(KEYS.session, found.id);
    emitChange();
    return found;
  },

  loginWithEmail(email: string, password: string): GranumUser {
    ensureSeeded();
    const normalized = email.trim().toLowerCase();
    const users = this.listUsers();
    const found = users.find(
      (u) => u.email.toLowerCase() === normalized && (u.password ?? 'demo') === password
    );
    if (!found) {
      throw new Error('Credenciales inválidas. Verifica tu correo y contraseña.');
    }
    localStorage.setItem(KEYS.session, found.id);
    emitChange();
    return found;
  },

  registerAccount(input: {
    name: string;
    email: string;
    password: string;
    role: Exclude<UserRole, 'admin'>;
    organization: string;
    city?: string;
  }): GranumUser {
    ensureSeeded();
    if ((input.role as string) === 'admin') {
      throw new Error('El registro público de administrador está deshabilitado.');
    }
    const users = this.listUsers();
    const normalized = input.email.trim().toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === normalized)) {
      throw new Error('Ya existe una cuenta registrada con este correo.');
    }
    const created: GranumUser = {
      id: `usr-${Date.now().toString(36)}`,
      name: input.name.trim(),
      email: normalized,
      password: input.password,
      role: input.role,
      organization: input.organization.trim(),
      city: input.city?.trim() || undefined,
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    writeJson(KEYS.users, [...users, created]);
    localStorage.setItem(KEYS.session, created.id);
    emitChange();
    return created;
  },

  logout(): void {
    localStorage.removeItem(KEYS.session);
    emitChange();
  },
};

// -----------------------------------------------------------------------------
// S3 Image Upload Service Adapter (File object -> compressed JPEG dataURL + S3 key)
// -----------------------------------------------------------------------------

async function fileToCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Error reading photo file'));
    reader.onload = () => {
      const rawDataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const maxSide = 1280;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(maxSide / width, maxSide / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const imageUploadService = {
  async uploadFile(
    file: File,
    scopePath: string,
    caption?: string
  ): Promise<PhotoAttachment> {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const s3Key = `granum/${scopePath}/${Date.now()}_${safeName}`;
    const previewUrl = await fileToCompressedDataUrl(file);
    return {
      id: `ph-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      fileName: file.name,
      mimeType: file.type || 'image/jpeg',
      sizeBytes: file.size,
      s3Key,
      previewUrl,
      caption,
    };
  },
};

// -----------------------------------------------------------------------------
// Core Data & Offline Sync Services
// -----------------------------------------------------------------------------

export const granumStore = {
  getAllFincas(): Finca[] {
    ensureSeeded();
    return readJson<Finca[]>(KEYS.fincas, SEED_FINCAS);
  },

  getAllOriginLots(): OriginLot[] {
    ensureSeeded();
    return readJson<OriginLot[]>(KEYS.originLots, SEED_ORIGIN_LOTS);
  },

  getAllRoastLots(): RoastLot[] {
    ensureSeeded();
    return readJson<RoastLot[]>(KEYS.roastLots, SEED_ROAST_LOTS);
  },

  // Producer never sees linked roast lots
  getProducerFincas(producerId: string): Finca[] {
    return this.getAllFincas().filter((f) => f.producerId === producerId);
  },

  getProducerOriginLots(producerId: string): OriginLot[] {
    return this.getAllOriginLots().filter((l) => l.producerId === producerId);
  },

  lookupOriginLotByCode(code: string): { originLot: OriginLot; finca: Finca } | null {
    const clean = code.trim().toUpperCase();
    const originLot = this.getAllOriginLots().find((o) => o.code.toUpperCase() === clean);
    if (!originLot) return null;
    const finca = this.getAllFincas().find((f) => f.id === originLot.fincaId);
    if (!finca) return null;
    return { originLot, finca };
  },

  getRoasterLots(roasterId: string): RoastLot[] {
    return this.getAllRoastLots().filter((r) => r.roasterId === roasterId);
  },

  canDownloadQrSticker(roastLot: RoastLot, originLot?: OriginLot | null): boolean {
    const origin =
      originLot ?? this.getAllOriginLots().find((o) => o.code === roastLot.originLotCode);
    return origin?.approvalStatus === 'approved' && roastLot.approvalStatus === 'approved';
  },

  async createRoastLotOnline(
    input: Omit<RoastLot, 'id' | 'publicId' | 'approvalStatus' | 'createdAt' | 'updatedAt' | 'photos'>,
    files: File[]
  ): Promise<RoastLot> {
    if (!isEffectiveOnline()) {
      throw new Error('El módulo de Tostador requiere conexión a internet.');
    }
    const lookup = this.lookupOriginLotByCode(input.originLotCode);
    if (!lookup) {
      throw new Error('Código de lote de origen no encontrado.');
    }
    const id = `rst-${Date.now().toString(36)}`;
    const slugBase = lookup.originLot.code.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const publicId = `${slugBase}-${Math.random().toString(36).slice(2, 6)}`;

    const photos: PhotoAttachment[] = [];
    for (const file of files) {
      photos.push(await imageUploadService.uploadFile(file, `roasts/${input.roasterId}/${id}`));
    }

    const now = new Date().toISOString();
    const created: RoastLot = {
      ...input,
      id,
      publicId,
      originLotCode: lookup.originLot.code,
      photos,
      approvalStatus: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    const all = this.getAllRoastLots();
    writeJson(KEYS.roastLots, [created, ...all]);
    emitChange();
    return created;
  },

  reviewOriginLot(
    lotId: string,
    decision: 'approved' | 'rejected',
    adminName: string,
    rejectionNote?: string
  ): void {
    const all = this.getAllOriginLots();
    const now = new Date().toISOString();
    const updated = all.map((lot) =>
      lot.id === lotId
        ? {
            ...lot,
            approvalStatus: decision,
            reviewedBy: adminName,
            reviewedAt: now,
            rejectionNote: decision === 'rejected' ? rejectionNote?.trim() || 'Requiere revisión en finca.' : undefined,
            updatedAt: now,
          }
        : lot
    );
    writeJson(KEYS.originLots, updated);
    emitChange();
  },

  reviewRoastLot(
    roastId: string,
    decision: 'approved' | 'rejected',
    adminName: string,
    rejectionNote?: string
  ): void {
    const all = this.getAllRoastLots();
    const now = new Date().toISOString();
    const updated = all.map((lot) =>
      lot.id === roastId
        ? {
            ...lot,
            approvalStatus: decision,
            reviewedBy: adminName,
            reviewedAt: now,
            rejectionNote: decision === 'rejected' ? rejectionNote?.trim() || 'Requiere ajuste de datos o fotos.' : undefined,
            updatedAt: now,
          }
        : lot
    );
    writeJson(KEYS.roastLots, updated);
    emitChange();
  },

  getPublicLotById(publicId: string): PublicTraceabilityBundle | null {
    const roastLot = this.getAllRoastLots().find((r) => r.publicId === publicId);
    if (!roastLot || roastLot.approvalStatus !== 'approved') {
      return null;
    }
    const originLot = this.getAllOriginLots().find(
      (o) => o.code === roastLot.originLotCode && o.approvalStatus === 'approved'
    );
    if (!originLot) {
      return null;
    }
    const finca = this.getAllFincas().find((f) => f.id === originLot.fincaId);
    if (!finca) {
      return null;
    }
    return { roastLot, originLot, finca };
  },
};

export const offlineSyncService = {
  async listQueue(producerId?: string): Promise<OfflineQueueItem[]> {
    return getQueueItems(producerId);
  },

  async resolveMediaPreviewUrl(mediaId: string): Promise<string | null> {
    const record = await getMediaFile(mediaId);
    if (!record) return null;
    return URL.createObjectURL(record.file);
  },

  async saveFincaWithOfflineSupport(
    fincaInput: Omit<Finca, 'id' | 'photos' | 'syncStatus' | 'createdAt' | 'updatedAt'>,
    files: File[]
  ): Promise<{ finca: Finca; syncedImmediately: boolean }> {
    const now = new Date().toISOString();
    const fincaId = `fnc-${Date.now().toString(36)}`;
    const mediaIds: string[] = [];
    const stagedPhotos: PhotoAttachment[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const mediaId = `med-${Date.now().toString(36)}-${i}`;
      await saveMediaFile(mediaId, file);
      mediaIds.push(mediaId);
      stagedPhotos.push({
        id: `ph-${mediaId}`,
        fileName: file.name,
        mimeType: file.type || 'image/jpeg',
        sizeBytes: file.size,
        s3Key: `pending-s3/${fincaId}/${file.name}`,
        previewUrl: '',
        idbMediaId: mediaId,
      });
    }

    const queuedFinca: Finca = {
      ...fincaInput,
      id: fincaId,
      photos: stagedPhotos,
      syncStatus: 'local_queued',
      createdAt: now,
      updatedAt: now,
    };

    const queueItem: OfflineQueueItem = {
      queueId: `q-${Date.now().toString(36)}`,
      entityType: 'finca',
      entityId: fincaId,
      producerId: fincaInput.producerId,
      payload: queuedFinca,
      mediaIds,
      status: 'queued',
      attempts: 0,
      createdAt: now,
      updatedAt: now,
    };

    await putQueueItem(queueItem);
    emitChange();

    if (isEffectiveOnline()) {
      await this.syncProducerQueue(fincaInput.producerId);
      const synced = granumStore.getProducerFincas(fincaInput.producerId).find((f) => f.id === fincaId);
      if (synced) {
        return { finca: synced, syncedImmediately: true };
      }
    }

    return { finca: queuedFinca, syncedImmediately: false };
  },

  async saveOriginLotWithOfflineSupport(
    lotInput: Omit<
      OriginLot,
      'id' | 'code' | 'photos' | 'approvalStatus' | 'syncStatus' | 'createdAt' | 'updatedAt'
    >,
    files: File[],
    fincaShortName: string
  ): Promise<{ lot: OriginLot; syncedImmediately: boolean }> {
    const now = new Date().toISOString();
    const lotId = `org-${Date.now().toString(36)}`;
    const prefix = fincaShortName
      .replace(/[^a-zA-Z]/g, '')
      .slice(0, 3)
      .toUpperCase() || 'LOT';
    const suffix = Math.floor(10 + Math.random() * 89);
    const code = `GRN-26-${prefix}-${suffix}`;

    const mediaIds: string[] = [];
    const stagedPhotos: PhotoAttachment[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const mediaId = `med-${Date.now().toString(36)}-${i}`;
      await saveMediaFile(mediaId, file);
      mediaIds.push(mediaId);
      stagedPhotos.push({
        id: `ph-${mediaId}`,
        fileName: file.name,
        mimeType: file.type || 'image/jpeg',
        sizeBytes: file.size,
        s3Key: `pending-s3/${lotId}/${file.name}`,
        previewUrl: '',
        idbMediaId: mediaId,
      });
    }

    const queuedLot: OriginLot = {
      ...lotInput,
      id: lotId,
      code,
      photos: stagedPhotos,
      approvalStatus: 'pending',
      syncStatus: 'local_queued',
      createdAt: now,
      updatedAt: now,
    };

    const queueItem: OfflineQueueItem = {
      queueId: `q-${Date.now().toString(36)}`,
      entityType: 'originLot',
      entityId: lotId,
      producerId: lotInput.producerId,
      payload: queuedLot,
      mediaIds,
      status: 'queued',
      attempts: 0,
      createdAt: now,
      updatedAt: now,
    };

    await putQueueItem(queueItem);
    emitChange();

    if (isEffectiveOnline()) {
      await this.syncProducerQueue(lotInput.producerId);
      const synced = granumStore
        .getProducerOriginLots(lotInput.producerId)
        .find((l) => l.id === lotId);
      if (synced) {
        return { lot: synced, syncedImmediately: true };
      }
    }

    return { lot: queuedLot, syncedImmediately: false };
  },

  async syncProducerQueue(producerId: string): Promise<{ syncedCount: number; failedCount: number }> {
    if (!isEffectiveOnline()) {
      return { syncedCount: 0, failedCount: 0 };
    }

    const items = await getQueueItems(producerId);
    const pending = items.filter((item) => item.status === 'queued' || item.status === 'failed');
    let syncedCount = 0;
    let failedCount = 0;

    for (const item of pending) {
      try {
        await putQueueItem({
          ...item,
          status: 'syncing',
          attempts: item.attempts + 1,
          updatedAt: new Date().toISOString(),
        });
        emitChange();

        const uploadedPhotos: PhotoAttachment[] = [];
        for (const mediaId of item.mediaIds) {
          const media = await getMediaFile(mediaId);
          if (media) {
            const uploaded = await imageUploadService.uploadFile(
              media.file,
              `origins/${producerId}/${item.entityId}`
            );
            uploadedPhotos.push(uploaded);
          }
        }

        const now = new Date().toISOString();
        if (item.entityType === 'finca') {
          const fincaPayload = item.payload as Finca;
          const committed: Finca = {
            ...fincaPayload,
            photos: uploadedPhotos,
            syncStatus: 'synced',
            updatedAt: now,
          };
          const existing = granumStore.getAllFincas().filter((f) => f.id !== committed.id);
          writeJson(KEYS.fincas, [committed, ...existing]);
        } else {
          const lotPayload = item.payload as OriginLot;
          const committed: OriginLot = {
            ...lotPayload,
            photos: uploadedPhotos,
            syncStatus: 'synced',
            updatedAt: now,
          };
          const existing = granumStore.getAllOriginLots().filter((l) => l.id !== committed.id);
          writeJson(KEYS.originLots, [committed, ...existing]);
        }

        for (const mediaId of item.mediaIds) {
          await deleteMediaFile(mediaId);
        }
        await removeQueueItem(item.queueId);
        syncedCount += 1;
        emitChange();
      } catch (err) {
        failedCount += 1;
        await putQueueItem({
          ...item,
          status: 'failed',
          lastError: err instanceof Error ? err.message : 'Sync failed',
          updatedAt: new Date().toISOString(),
        });
        emitChange();
      }
    }

    return { syncedCount, failedCount };
  },
};

// -----------------------------------------------------------------------------
// On-Demand Translation Service (Cache + /api/translate)
// -----------------------------------------------------------------------------

export const translationService = {
  getCached(cacheKey: string): Record<string, string> | null {
    const cache = readJson<Record<string, Record<string, string>>>(KEYS.translationCache, {});
    return cache[cacheKey] ?? null;
  },

  setCached(cacheKey: string, value: Record<string, string>): void {
    const cache = readJson<Record<string, Record<string, string>>>(KEYS.translationCache, {});
    cache[cacheKey] = value;
    writeJson(KEYS.translationCache, cache);
  },

  async translateFieldsToEnglish(
    cacheKey: string,
    texts: Record<string, string>
  ): Promise<{ translations: Record<string, string>; fromCache: boolean; error?: string }> {
    const nonEmpty = Object.fromEntries(
      Object.entries(texts).filter(([, v]) => typeof v === 'string' && v.trim().length > 0)
    );
    if (Object.keys(nonEmpty).length === 0) {
      return { translations: {}, fromCache: true };
    }

    const cached = this.getCached(cacheKey);
    if (cached && Object.keys(nonEmpty).every((k) => Boolean(cached[k]))) {
      return { translations: cached, fromCache: true };
    }

    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts: nonEmpty, targetLang: 'en' }),
      });

      const data = (await response.json()) as {
        translations?: Record<string, string>;
        error?: string;
      };

      if (!response.ok || !data.translations) {
        return {
          translations: nonEmpty,
          fromCache: false,
          error: data.error || 'No se pudo traducir automáticamente.',
        };
      }

      const merged = { ...(cached ?? {}), ...data.translations };
      this.setCached(cacheKey, merged);
      return { translations: merged, fromCache: false };
    } catch (err) {
      return {
        translations: nonEmpty,
        fromCache: false,
        error: err instanceof Error ? err.message : 'Sin conexión para traducir.',
      };
    }
  },
};
