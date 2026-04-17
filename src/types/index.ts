// Re-export store types
import type { EnterpriseConfig } from '@/stores/authStore';
export type {
  EnterpriseConfig,
  CustomField,
  Location,
  Purpose,
  DeviceInfo,
} from '@/stores/authStore';

// Visitor types
export interface Visitor {
  id: string;
  localId: string;
  serverId?: string;
  enterpriseId: string;
  visitorName: string;
  phone: string;
  purpose: string;
  floor?: number;
  personVisited?: string;
  company?: string;
  entryTime: string;
  entryDate: string;
  deviceName: string;
  deviceLocation: string;
  customData?: Record<string, unknown>;
  synced: boolean;
  syncedAt?: number;
  deleted: boolean;
  createdAt: number;
}

// Sync types
export interface SyncLog {
  id: string;
  type: 'auto' | 'manual';
  status: 'success' | 'partial' | 'failed';
  uploadedCount: number;
  errorCount: number;
  errorDetails?: string[];
  durationMs: number;
  createdAt: number;
}

export interface SyncResult {
  successful: string[];
  failed: Array<{ localId: string; error: string }>;
  total: number;
  errorCount: number;
}

export interface BatchCreateResult {
  total: number;
  success: number;
  failed: number;
  results: Array<{
    localId: string;
    serverId?: string;
    error?: string;
  }>;
}

// API types
export interface ValidateCodeResponse {
  valid: boolean;
  enterprise?: {
    id: string;
    name: string;
    logoUrl?: string;
  };
  config?: EnterpriseConfig;
  error?: string;
}

export interface RegisterDeviceResponse {
  deviceId: string;
  authToken: string;
}

export interface HeartbeatResponse {
  status: string;
  serverTime: string;
}

// Form types
export interface VisitorFormData {
  visitorName: string;
  phone: string;
  purpose: string;
  floor?: number;
  personVisited?: string;
  company?: string;
  customData?: Record<string, unknown>;
}

// Navigation types
export type OnboardingStep =
  | 'language'
  | 'authenticate'
  | 'download'
  | 'configure'
  | 'permissions'
  | 'ready';

// Filter types
export interface HistoryFilters {
  search: string;
  startDate: string;
  endDate: string;
  purpose?: string;
  location?: string;
  syncStatus: 'all' | 'synced' | 'pending';
}

// Storage types
export interface StorageInfo {
  totalSize: number;
  unsyncedCount: number;
  syncedCount: number;
  cacheSize: number;
}
