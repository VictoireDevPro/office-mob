import { Q } from '@nozbe/watermelondb';
import { database, syncLogsCollection, Visitor } from '@/db';
import { syncQueue, QueuedVisitor } from './SyncQueue';
import { apiClient, BatchCreateResponse } from '../api/client';
import { getDeviceId, getEnterpriseId } from '../api/auth';

export type SyncType = 'auto' | 'manual';
export type SyncStatus = 'success' | 'partial' | 'failed';

export interface SyncResult {
  type: SyncType;
  status: SyncStatus;
  uploadedCount: number;
  errorCount: number;
  errors: Array<{ localId: string; visitorName: string; error: string }>;
  durationMs: number;
}

const BATCH_SIZE = 100;

/**
 * Chunk an array into smaller arrays of a given size
 */
function chunk<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

/**
 * SyncEngine orchestrates the synchronization of local visitor data
 * to the Convex backend. It handles batching, error tracking, and logging.
 */
export class SyncEngine {
  private isSyncing = false;

  /**
   * Check if a sync is currently in progress
   */
  get isRunning(): boolean {
    return this.isSyncing;
  }

  /**
   * Perform a full sync of pending visitors to the server
   */
  async sync(type: SyncType = 'manual'): Promise<SyncResult> {
    if (this.isSyncing) {
      throw new Error('Sync already in progress');
    }

    this.isSyncing = true;
    const startTime = Date.now();

    try {
      // Get credentials
      const [deviceId, enterpriseId] = await Promise.all([
        getDeviceId(),
        getEnterpriseId(),
      ]);

      if (!deviceId || !enterpriseId) {
        throw new Error('Device not properly configured');
      }

      // Get pending visitors
      const pendingVisitors = await syncQueue.getPendingVisitors();

      if (pendingVisitors.length === 0) {
        const result: SyncResult = {
          type,
          status: 'success',
          uploadedCount: 0,
          errorCount: 0,
          errors: [],
          durationMs: Date.now() - startTime,
        };
        await this.logSync(result);
        return result;
      }

      // Convert to API format
      const queuedVisitors = pendingVisitors.map((v) =>
        syncQueue.toQueuedVisitor(v)
      );

      // Batch upload
      const { successful, failed } = await this.batchUpload(
        queuedVisitors,
        enterpriseId,
        deviceId
      );

      // Mark successful entries as synced
      if (successful.length > 0) {
        await syncQueue.markSynced(successful);
      }

      // Build error details
      const errors = failed.map((f) => {
        const visitor = pendingVisitors.find((v) => v.localId === f.localId);
        return {
          localId: f.localId,
          visitorName: visitor?.visitorName ?? 'Unknown',
          error: f.error,
        };
      });

      // Determine status
      let status: SyncStatus;
      if (failed.length === 0) {
        status = 'success';
      } else if (successful.length > 0) {
        status = 'partial';
      } else {
        status = 'failed';
      }

      const result: SyncResult = {
        type,
        status,
        uploadedCount: successful.length,
        errorCount: failed.length,
        errors,
        durationMs: Date.now() - startTime,
      };

      // Log sync result
      await this.logSync(result);

      // Send heartbeat
      await this.sendHeartbeat(deviceId);

      return result;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      const result: SyncResult = {
        type,
        status: 'failed',
        uploadedCount: 0,
        errorCount: 1,
        errors: [{ localId: '', visitorName: '', error: errorMessage }],
        durationMs: Date.now() - startTime,
      };

      await this.logSync(result);
      throw error;
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * Upload visitors in batches
   */
  private async batchUpload(
    visitors: QueuedVisitor[],
    enterpriseId: string,
    deviceId: string
  ): Promise<BatchCreateResponse> {
    const batches = chunk(visitors, BATCH_SIZE);
    const allSuccessful: Array<{ localId: string; serverId: string }> = [];
    const allFailed: Array<{ localId: string; error: string }> = [];

    for (const batch of batches) {
      try {
        const response = await apiClient.batchCreateVisitors({
          enterpriseId,
          deviceId,
          visitors: batch.map((v) => ({
            localId: v.localId,
            visitorName: v.visitorName,
            phone: v.phone,
            purpose: v.purpose,
            floor: v.floor,
            personVisited: v.personVisited,
            company: v.company,
            entryTime: v.entryTime,
            entryDate: v.entryDate,
            deviceName: v.deviceName,
            deviceLocation: v.deviceLocation,
            customData: v.customData,
          })),
        });

        allSuccessful.push(...response.successful);
        allFailed.push(...response.failed);
      } catch (error) {
        // If batch fails entirely, mark all as failed
        const errorMessage =
          error instanceof Error ? error.message : 'Batch upload failed';
        allFailed.push(
          ...batch.map((v) => ({ localId: v.localId, error: errorMessage }))
        );
      }
    }

    return { successful: allSuccessful, failed: allFailed };
  }

  /**
   * Log sync result to database
   */
  private async logSync(result: SyncResult): Promise<void> {
    try {
      await database.write(async () => {
        await syncLogsCollection.create((log) => {
          log.type = result.type;
          log.status = result.status;
          log.uploadedCount = result.uploadedCount;
          log.errorCount = result.errorCount;
          log.errorDetails = result.errors;
          log.durationMs = result.durationMs;
        });
      });
    } catch (error) {
      console.error('Failed to log sync result:', error);
    }
  }

  /**
   * Send heartbeat to server
   */
  private async sendHeartbeat(deviceId: string): Promise<void> {
    try {
      const pendingCount = await syncQueue.getPendingCount();
      await apiClient.heartbeat({
        deviceId,
        pendingEntriesCount: pendingCount,
        lastSyncAt: Date.now(),
      });
    } catch (error) {
      console.error('Failed to send heartbeat:', error);
      // Don't throw - heartbeat failure shouldn't break sync
    }
  }

  /**
   * Get recent sync logs
   */
  async getRecentSyncLogs(limit = 10) {
    return syncLogsCollection
      .query(Q.sortBy('created_at', Q.desc), Q.take(limit))
      .fetch();
  }
}

export const syncEngine = new SyncEngine();
