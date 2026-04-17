import { useState, useCallback, useEffect } from 'react';
import { syncEngine, syncQueue, SyncResult, SyncType } from '@/services/sync';
import { useSyncStore } from '@/stores/syncStore';

/**
 * Hook for managing sync operations
 */
export function useSync() {
  const {
    isSyncing,
    lastSyncAt,
    pendingCount,
    lastSyncResult,
    setIsSyncing,
    setLastSyncAt,
    setPendingCount,
    setLastSyncResult,
  } = useSyncStore();

  const [error, setError] = useState<string | null>(null);

  // Refresh pending count
  const refreshPendingCount = useCallback(async () => {
    try {
      const count = await syncQueue.getPendingCount();
      setPendingCount(count);
    } catch (err) {
      console.error('Failed to get pending count:', err);
    }
  }, [setPendingCount]);

  // Perform sync
  const sync = useCallback(
    async (type: SyncType = 'manual'): Promise<SyncResult | null> => {
      if (isSyncing) return null;

      setError(null);
      setIsSyncing(true);

      try {
        const result = await syncEngine.sync(type);
        setLastSyncAt(Date.now());
        setLastSyncResult(result);
        await refreshPendingCount();
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Sync failed';
        setError(message);
        return null;
      } finally {
        setIsSyncing(false);
      }
    },
    [
      isSyncing,
      setIsSyncing,
      setLastSyncAt,
      setLastSyncResult,
      refreshPendingCount,
    ]
  );

  // Initialize pending count on mount
  useEffect(() => {
    refreshPendingCount();
  }, [refreshPendingCount]);

  return {
    // State
    isSyncing,
    lastSyncAt,
    pendingCount,
    lastSyncResult,
    error,

    // Actions
    sync,
    refreshPendingCount,
  };
}

/**
 * Hook for getting recent sync history
 */
export function useSyncHistory(limit = 10) {
  const [logs, setLogs] = useState<Awaited<
    ReturnType<typeof syncEngine.getRecentSyncLogs>
  > | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const recentLogs = await syncEngine.getRecentSyncLogs(limit);
      setLogs(recentLogs);
    } catch (error) {
      console.error('Failed to get sync logs:', error);
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { logs, loading, refresh };
}
