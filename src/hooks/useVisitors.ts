import { useState, useEffect, useCallback } from 'react';
import { Q } from '@nozbe/watermelondb';
import { database, visitorsCollection, Visitor } from '@/db';
import { useAuthStore } from '@/stores/authStore';
import { syncQueue } from '@/services/sync';
import { generateUUID } from '@/utils/uuid';

export interface CreateVisitorParams {
  visitorName: string;
  phone: string;
  purpose: string;
  floor?: number;
  personVisited?: string;
  company?: string;
  customData?: Record<string, unknown>;
}

/**
 * Hook for managing visitor entries
 */
export function useVisitors() {
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [loading, setLoading] = useState(true);
  const { enterpriseId, deviceName, deviceLocation } = useAuthStore((s) => ({
    enterpriseId: s.enterpriseId,
    deviceName: s.deviceName,
    deviceLocation: s.deviceLocation,
  }));

  // Fetch today's visitors
  const fetchTodaysVisitors = useCallback(async () => {
    if (!enterpriseId) return;

    setLoading(true);
    try {
      const todaysVisitors = await syncQueue.getTodaysVisitors();
      setVisitors(todaysVisitors);
    } catch (error) {
      console.error('Failed to fetch visitors:', error);
    } finally {
      setLoading(false);
    }
  }, [enterpriseId]);

  // Create a new visitor entry
  const createVisitor = useCallback(
    async (params: CreateVisitorParams): Promise<Visitor | null> => {
      if (!enterpriseId || !deviceName || !deviceLocation) {
        console.error('Device not configured');
        return null;
      }

      try {
        const now = new Date();
        const entryDate = now.toISOString().split('T')[0];
        const entryTime = now.toTimeString().slice(0, 5); // HH:mm

        let newVisitor: Visitor | null = null;

        await database.write(async () => {
          newVisitor = await visitorsCollection.create((visitor) => {
            visitor.localId = generateUUID();
            visitor.enterpriseId = enterpriseId;
            visitor.visitorName = params.visitorName;
            visitor.phone = params.phone;
            visitor.purpose = params.purpose;
            visitor.floor = params.floor;
            visitor.personVisited = params.personVisited;
            visitor.company = params.company;
            visitor.entryTime = entryTime;
            visitor.entryDate = entryDate;
            visitor.deviceName = deviceName;
            visitor.deviceLocation = deviceLocation;
            visitor.customData = params.customData ?? {};
            visitor.synced = false;
            visitor.deleted = false;
          });
        });

        // Refresh the list
        await fetchTodaysVisitors();

        return newVisitor;
      } catch (error) {
        console.error('Failed to create visitor:', error);
        return null;
      }
    },
    [enterpriseId, deviceName, deviceLocation, fetchTodaysVisitors]
  );

  // Soft delete a visitor
  const deleteVisitor = useCallback(
    async (visitorId: string): Promise<boolean> => {
      try {
        const visitor = await visitorsCollection.find(visitorId);
        await visitor.softDelete();
        await fetchTodaysVisitors();
        return true;
      } catch (error) {
        console.error('Failed to delete visitor:', error);
        return false;
      }
    },
    [fetchTodaysVisitors]
  );

  // Initialize on mount
  useEffect(() => {
    fetchTodaysVisitors();
  }, [fetchTodaysVisitors]);

  // Subscribe to changes
  useEffect(() => {
    if (!enterpriseId) return;

    const today = new Date().toISOString().split('T')[0];
    const subscription = visitorsCollection
      .query(Q.where('entry_date', today), Q.where('deleted', false))
      .observe()
      .subscribe((updatedVisitors) => {
        setVisitors(updatedVisitors);
      });

    return () => subscription.unsubscribe();
  }, [enterpriseId]);

  return {
    visitors,
    loading,
    createVisitor,
    deleteVisitor,
    refresh: fetchTodaysVisitors,
  };
}

/**
 * Hook for searching visitors by date range
 */
export function useVisitorSearch() {
  const [results, setResults] = useState<Visitor[]>([]);
  const [loading, setLoading] = useState(false);

  const search = useCallback(
    async (startDate: string, endDate: string): Promise<void> => {
      setLoading(true);
      try {
        const visitors = await syncQueue.getVisitorsByDateRange(
          startDate,
          endDate
        );
        setResults(visitors);
      } catch (error) {
        console.error('Failed to search visitors:', error);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const searchByPhone = useCallback(async (phone: string): Promise<void> => {
    setLoading(true);
    try {
      const visitors = await visitorsCollection
        .query(Q.where('phone', Q.like(`%${phone}%`)), Q.where('deleted', false))
        .fetch();
      setResults(visitors);
    } catch (error) {
      console.error('Failed to search by phone:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    results,
    loading,
    search,
    searchByPhone,
  };
}
