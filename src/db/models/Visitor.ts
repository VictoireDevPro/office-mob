import { Model } from '@nozbe/watermelondb';
import {
  field,
  date,
  json,
  readonly,
  writer,
} from '@nozbe/watermelondb/decorators';

// JSON sanitizer for custom data
const sanitizeObject = (raw: unknown): Record<string, unknown> => {
  if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      return {};
    }
  }
  return {};
};

export default class Visitor extends Model {
  static table = 'visitors';

  // Identifiers
  @field('local_id') localId!: string;
  @field('server_id') serverId?: string;
  @field('enterprise_id') enterpriseId!: string;

  // Visitor info
  @field('visitor_name') visitorName!: string;
  @field('phone') phone!: string;
  @field('purpose') purpose!: string;
  @field('floor') floor?: number;
  @field('person_visited') personVisited?: string;
  @field('company') company?: string;

  // Entry details
  @field('entry_time') entryTime!: string;
  @field('entry_date') entryDate!: string;

  // Device info (snapshot at time of entry)
  @field('device_name') deviceName!: string;
  @field('device_location') deviceLocation!: string;

  // Custom data
  @json('custom_data', sanitizeObject)
  customData!: Record<string, unknown>;

  // Sync status
  @field('synced') synced!: boolean;
  @date('synced_at') syncedAt?: Date;

  // Soft delete
  @field('deleted') deleted!: boolean;
  @date('deleted_at') deletedAt?: Date;

  // Timestamps
  @readonly @date('created_at') createdAt!: Date;
  @date('updated_at') updatedAt!: Date;

  // Mark as synced after successful upload
  @writer async markSynced(serverId: string) {
    await this.update((visitor) => {
      visitor.serverId = serverId;
      visitor.synced = true;
      visitor.syncedAt = new Date();
    });
  }

  // Soft delete the visitor entry
  @writer async softDelete() {
    await this.update((visitor) => {
      visitor.deleted = true;
      visitor.deletedAt = new Date();
    });
  }

  // Get display name (first name + last initial for privacy in lists)
  get displayName(): string {
    const parts = this.visitorName.trim().split(' ');
    if (parts.length === 1) return parts[0];
    return `${parts[0]} ${parts[parts.length - 1][0]}.`;
  }

  // Get initials for avatar
  get initials(): string {
    const parts = this.visitorName.trim().split(' ').filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0][0].toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  // Format entry time for display (assumes entry_time is HH:mm format)
  get formattedEntryTime(): string {
    return this.entryTime;
  }

  // Check if visitor was added today
  get isToday(): boolean {
    const today = new Date().toISOString().split('T')[0];
    return this.entryDate === today;
  }

  // Get sync status label
  get syncStatusLabel(): 'synced' | 'pending' | 'failed' {
    if (this.synced) return 'synced';
    // Could add retry logic tracking later
    return 'pending';
  }
}
