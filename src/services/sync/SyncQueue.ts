import { Q } from '@nozbe/watermelondb';
import { database, visitorsCollection, Visitor } from '@/db';

export interface QueuedVisitor {
  id: string;
  localId: string;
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
  customData: Record<string, unknown>;
  createdAt: number;
}

/**
 * SyncQueue manages pending visitor entries that need to be synced to the server.
 * It provides methods to get pending items, mark items as synced, and track failed syncs.
 */
export class SyncQueue {
  /**
   * Get all pending (unsynced) visitors
   */
  async getPendingVisitors(): Promise<Visitor[]> {
    return visitorsCollection
      .query(Q.where('synced', false), Q.where('deleted', false))
      .fetch();
  }

  /**
   * Get count of pending visitors
   */
  async getPendingCount(): Promise<number> {
    return visitorsCollection
      .query(Q.where('synced', false), Q.where('deleted', false))
      .fetchCount();
  }

  /**
   * Convert Visitor model to queued visitor format for API
   */
  toQueuedVisitor(visitor: Visitor): QueuedVisitor {
    return {
      id: visitor.id,
      localId: visitor.localId,
      visitorName: visitor.visitorName,
      phone: visitor.phone,
      purpose: visitor.purpose,
      floor: visitor.floor,
      personVisited: visitor.personVisited,
      company: visitor.company,
      entryTime: visitor.entryTime,
      entryDate: visitor.entryDate,
      deviceName: visitor.deviceName,
      deviceLocation: visitor.deviceLocation,
      customData: visitor.customData,
      createdAt: visitor.createdAt.getTime(),
    };
  }

  /**
   * Mark visitors as synced with their server IDs
   */
  async markSynced(
    results: Array<{ localId: string; serverId: string }>
  ): Promise<void> {
    await database.write(async () => {
      const visitors = await visitorsCollection
        .query(Q.where('local_id', Q.oneOf(results.map((r) => r.localId))))
        .fetch();

      const updates = visitors.map((visitor) => {
        const result = results.find((r) => r.localId === visitor.localId);
        if (result) {
          return visitor.prepareUpdate((v) => {
            v.serverId = result.serverId;
            v.synced = true;
            v.syncedAt = new Date();
          });
        }
        return null;
      });

      await database.batch(...updates.filter(Boolean));
    });
  }

  /**
   * Get visitors that were created today
   */
  async getTodaysVisitors(): Promise<Visitor[]> {
    const today = new Date().toISOString().split('T')[0];
    return visitorsCollection
      .query(Q.where('entry_date', today), Q.where('deleted', false))
      .fetch();
  }

  /**
   * Get visitors by date range
   */
  async getVisitorsByDateRange(
    startDate: string,
    endDate: string
  ): Promise<Visitor[]> {
    return visitorsCollection
      .query(
        Q.where('entry_date', Q.gte(startDate)),
        Q.where('entry_date', Q.lte(endDate)),
        Q.where('deleted', false)
      )
      .fetch();
  }
}

export const syncQueue = new SyncQueue();
