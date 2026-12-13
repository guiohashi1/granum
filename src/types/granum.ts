export type UserRole = 'productor' | 'tostador' | 'admin';
export type InternalLang = 'es' | 'pt';
export type PublicLang = 'es' | 'en';
export type PublicViewLevel = 'curioso' | 'tecnico';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type SyncStatus = 'local_queued' | 'syncing' | 'synced' | 'sync_error';

export interface GranumUser {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  organization: string;
  city?: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface PhotoAttachment {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  s3Key: string;
  previewUrl: string;
  idbMediaId?: string;
  caption?: string;
}

export interface Finca {
  id: string;
  producerId: string;
  producerName: string;
  name: string;
  country: string;
  region: string;
  municipality: string;
  altitudeMasl: number;
  totalAreaHa: number;
  coordinates?: {
    lat: number;
    lng: number;
  };
  shadeType: string;
  waterCare: string;
  responsibleManagementNotes: string;
  responsibleManagementNotesEn?: string;
  photos: PhotoAttachment[];
  syncStatus: SyncStatus;
  createdAt: string;
  updatedAt: string;
}

export interface OriginLot {
  id: string;
  code: string;
  fincaId: string;
  producerId: string;
  producerName: string;
  parcelName: string;
  harvestSeason: string;
  varieties: string;
  processMethod: string;
  harvestDate: string;
  dryingMethod: string;
  estimatedWeightKg: number;
  responsiblePractices: string;
  responsiblePracticesEn?: string;
  story: string;
  storyEn?: string;
  photos: PhotoAttachment[];
  approvalStatus: ApprovalStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionNote?: string;
  syncStatus: SyncStatus;
  createdAt: string;
  updatedAt: string;
}

export interface DryMillingData {
  hullingDate: string;
  moisturePct: number;
  waterActivity: number;
  screenSize: string;
  defectCount350g: number;
  greenWeightKg: number;
}

export interface RoastProfileData {
  roastDate: string;
  roastLevel: string;
  batchWeightKg: number;
  dropTempC: number;
  developmentTimePct: number;
  totalRoastTimeSec: number;
  roastNotes: string;
  roastNotesEn?: string;
}

export interface CuppingData {
  scoreSca?: number;
  fragrance: string;
  flavor: string;
  acidity: string;
  body: string;
  aftertaste: string;
  tastingDescriptors: string[];
  tastingNotes: string;
  tastingNotesEn?: string;
}

export interface RoastLot {
  id: string;
  publicId: string;
  roasterId: string;
  roasterName: string;
  roasteryName: string;
  roasteryCity: string;
  originLotCode: string;
  dryMilling: DryMillingData;
  roast: RoastProfileData;
  cupping: CuppingData;
  photos: PhotoAttachment[];
  approvalStatus: ApprovalStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OfflineQueueItem {
  queueId: string;
  entityType: 'finca' | 'originLot';
  entityId: string;
  producerId: string;
  payload: Finca | OriginLot;
  mediaIds: string[];
  status: 'queued' | 'syncing' | 'failed' | 'synced';
  attempts: number;
  lastError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicTraceabilityBundle {
  roastLot: RoastLot;
  originLot: OriginLot;
  finca: Finca;
}

const FORBIDDEN_TERMS_REGEX = /\b(pasaporte|passport|org[áa]nic[oa]?|org[âa]nic[oa]?|organic)\b/i;

export function findForbiddenComplianceTerm(input: string): string | null {
  const match = input.match(FORBIDDEN_TERMS_REGEX);
  return match ? match[0] : null;
}
