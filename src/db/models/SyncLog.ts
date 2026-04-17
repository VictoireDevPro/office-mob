import { Model } from '@nozbe/watermelondb';
import { field, date, json, readonly } from '@nozbe/watermelondb/decorators';

export type SyncType = 'auto' | 'manual';
export type SyncStatus = 'success' | 'partial' | 'failed';

export interface SyncErrorDetail {
  localId: string;
  visitorName: string;
  error: string;
  code?: string;
}

// JSON sanitizer for error details
const sanitizeErrorDetails = (raw: unknown): SyncErrorDetail[] => {
  if (Array.isArray(raw)) return raw as SyncErrorDetail[];
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

export default class SyncLog extends Model {
  static table = 'sync_logs';

  @field('type') type!: SyncType;
  @field('status') status!: SyncStatus;
  @field('uploaded_count') uploadedCount!: number;
  @field('error_count') errorCount!: number;

  @json('error_details', sanitizeErrorDetails)
  errorDetails!: SyncErrorDetail[];

  @field('duration_ms') durationMs!: number;

  @readonly @date('created_at') createdAt!: Date;

  // Get formatted duration
  get formattedDuration(): string {
    if (this.durationMs < 1000) {
      return `${this.durationMs}ms`;
    }
    const seconds = (this.durationMs / 1000).toFixed(1);
    return `${seconds}s`;
  }

  // Check if sync was successful
  get isSuccess(): boolean {
    return this.status === 'success';
  }

  // Check if sync had any errors
  get hasErrors(): boolean {
    return this.errorCount > 0;
  }

  // Get total entries processed
  get totalProcessed(): number {
    return this.uploadedCount + this.errorCount;
  }

  // Get success rate as percentage
  get successRate(): number {
    const total = this.totalProcessed;
    if (total === 0) return 100;
    return Math.round((this.uploadedCount / total) * 100);
  }

  // Get status icon name for UI
  get statusIcon(): 'checkmark-circle' | 'alert-circle' | 'close-circle' {
    switch (this.status) {
      case 'success':
        return 'checkmark-circle';
      case 'partial':
        return 'alert-circle';
      case 'failed':
        return 'close-circle';
    }
  }
}
